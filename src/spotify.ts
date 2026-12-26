export type Command='read'|'play'|'pause'|'park'|'next'|'previous'
export type Snapshot=[string,string,number,number]
export type Bridge=(action:Command)=>Promise<Snapshot>

export function serialized(bridge:Bridge):Bridge {
  let queue=Promise.resolve()
  return action=>{
    const op=queue.then(()=>bridge(action))
    queue=op.then(()=>{},()=>{})
    return op
  }
}

// Spotify advances its own queue. Observe title changes and pause the new
// song only when the previous one finished at or after the block boundary.
export class SpotifyDeck {
  title=''
  hint=''
  private retries=0
  duration=0
  currentTime=0
  private bridge:Bridge
  private generation=0
  private busy=false
  private lastRead=-Infinity
  private grace=0
  private now:()=>number
  private end:()=>void
  private fail:(message:string)=>void
  private due:()=>boolean
  private active=false
  private pending?:'previous'|'next'
  constructor(bridge:Bridge,now:()=>number,due:()=>boolean,end:()=>void,fail:(message:string)=>void) {
    this.bridge=bridge;this.now=now;this.due=due;this.end=end;this.fail=fail
  }
  play(){this.active=true;this.hint='';this.retries=0;this.grace=this.now()+5000;this.issue('play')}
  pause(){
    this.active=false
    this.hint=''
    this.pending=undefined
    const id=++this.generation
    this.busy=false
    return this.bridge('pause').catch(()=>{if(id===this.generation)this.fail('Sprawdź, czy Spotify jest wstrzymane.')})
  }
  previous(){this.skip('previous')}
  next(){this.skip('next')}
  private skip(action:'next'|'previous'){
    if(!this.active)return
    if(this.busy)this.pending=action
    else this.issue(action)
  }
  poll(){if(this.active&&!this.busy&&this.now()-this.lastRead>=(this.due()?220:650))this.issue('read')}
  private async issue(action:'play'|'next'|'previous'|'read'){
    const id=++this.generation
    let received=false
    this.busy=true
    this.lastRead=this.now()
    try{
      const data=await this.bridge(action)
      if(id!==this.generation)return
      received=true
      this.retries=0
      this.hint=''
      const [status,title,position,duration]=data
      // A repeated title is only a boundary if the reported position
      // actually wrapped from the last seconds back to the beginning.
      const wrapped=this.duration>10 && this.currentTime>=this.duration-2 &&
        position<=2 && duration>0 && status==='playing'
      const changed=(this.title&&title&&this.title!==title)||wrapped
      const ended=status==='stopped'||(status==='paused'&&this.duration>0&&this.currentTime>=this.duration-1)
      if(action!=='play'&&this.due()&&(changed||ended)){
        this.active=false
        this.pending=undefined
        await this.bridge(changed?'park':'pause')
        if(id===this.generation){this.title=title;this.currentTime=0;this.end()}
        return
      }
      if(status==='playing'&&title){
        this.title=title
        this.currentTime=position
        this.duration=duration
        this.grace=this.now()+2500
      } else if(this.now()>this.grace){
        throw Error('Spotify nie odtwarza muzyki. Wybierz playlistę i spróbuj ponownie.')
      }
    }catch(error){
      if(id!==this.generation)return
      // Only a failed status read is safe to repeat. Never repeat a skip,
      // never retry parking without a confirmed pause.
      if(!received&&action==='read'&&this.active&&!this.due()&&this.retries<2){
        this.retries++
        this.hint='Sprawdzam połączenie ze Spotify · próba '+this.retries+' z 2'
        return
      }
      this.hint=''
      this.active=false
      this.pending=undefined
      this.fail(String(error instanceof Error?error.message:error))
      void this.bridge('pause').catch(()=>{})
    }finally{
      if(id===this.generation){
        this.busy=false
        if(this.active&&this.pending){
          const pending=this.pending
          this.pending=undefined
          if(pending==='next'||!this.due())void this.issue(pending)
        }
      }
    }
  }
}
