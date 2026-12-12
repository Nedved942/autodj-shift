import {SpotifyDeck, type Bridge} from './spotify.ts'
import { first, following, type Block, type Plan } from './schedule.ts'

type Media = Pick<HTMLAudioElement,'currentTime'|'volume'|'duration'|'play'|'pause'|'onended'|'onerror'|'load'|'removeAttribute'>
type Deck = { index:number; media: Media | null }
const empty = ():Deck => ({ index:0, media:null })
const destroy = (d: Deck) => {
  const a=d.media
  d.media=null
  if (!a) return
  a.onended=null
  a.onerror=null
  a.pause()
  a.removeAttribute('src')
  a.load()
}

export class Player {
  plan: Plan
  queued: Plan | null = null
  block: Block
  decks = [empty(),empty()]
  state: 'scheduled'|'playing'|'paused'|'error'|'stopped'='scheduled'
  error=''
  spotify?: SpotifyDeck
  private serial=0
  private heldAt=0
  private fadeStart=0
  private create: (path:string)=>Media
  private clock: ()=>number
  private notify: ()=>void

  constructor(plan: Plan,create: (path:string)=>Media,notify:()=>void,clock:()=>number=Date.now,bridge?:Bridge) {
    this.plan=plan
    this.clock=clock
    this.create=create
    this.notify=notify
    this.block=first(plan,clock())
    if(bridge)this.spotify=new SpotifyDeck(bridge,clock,()=>this.waiting,()=>{
      if(this.state==='playing'&&this.style.spotify)this.rotate()
    },message=>{
      if(this.state==='stopped')return
      this.error=message
      this.heldAt=clock()
      this.state='error'
      this.notify()
    })
  }
  get deck(){return this.decks[this.block.side]}
  get style(){return this.plan.styles[this.block.side]}
  get now(){return this.state==='paused'||this.state==='error' ? this.heldAt : this.clock()}
  get waiting(){return this.now>=this.block.end && !this.style.set}

  tick(){
    const now=this.clock()
    if(this.state==='scheduled' && now>=this.block.from){
      if(now>=this.block.end) this.block=following(this.plan,this.block,now)
      this.play()
    }
    if(this.state!=='playing')return
    if(this.style.spotify){this.spotify?.poll();return}
    if(this.style.set && now>=this.block.end){this.rotate();return}
    const audio=this.deck.media
    if(audio && this.plan.fade && this.style.set){
      audio.volume=Math.max(0,Math.min(1,(now-this.fadeStart)/1000,(this.block.end-now)/1000))
    }
  }

  private play(){
    const d=this.deck, file=this.style.tracks[d.index]
    const token=++this.serial
    this.state='playing'
    this.error=''
    this.fadeStart=this.clock()
    if(this.style.spotify&&this.spotify){this.spotify.play();this.notify();return}
    const fail=()=>{
      if(token!==this.serial)return
      this.serial++
      this.heldAt=this.clock()
      this.state='error'
      this.error='Nie udało się odtworzyć „'+file.name+'”. Sprawdź dostęp do pliku lub wybierz następny.'
      destroy(d)
      this.notify()
    }
    try {
      const media=d.media??this.create(file.path)
      d.media=media
      media.volume=this.style.set && this.plan.fade ? 0 : 1
      media.onended=()=>{if(token===this.serial)this.next()}
      media.onerror=fail
      media.play().catch(fail)
    } catch {fail()}
    this.notify()
  }

  next(){
    if(this.state!=='playing' && this.state!=='error')return
    if(this.style.spotify){this.spotify?.next();return}
    if(this.state==='error')this.releaseClock()
    const d=this.deck
    this.serial++
    destroy(d)
    d.index=(d.index+1)%this.style.tracks.length
    if(this.clock()>=this.block.end) this.rotate()
    else this.play()
  }

  private rotate(){
    this.serial++
    this.deck.media?.pause()
    if(this.queued){
      const nextPlan=this.queued
      for(const [i,style] of this.plan.styles.entries()){
        const next=nextPlan.styles[i]
        if(style.set!==next.set || style.tracks.length!==next.tracks.length ||
           style.tracks.some((track,k)=>track.path!==next.tracks[k].path)){
          destroy(this.decks[i])
          this.decks[i]=empty()
        }
      }
      this.plan=nextPlan
      this.queued=null
    }
    this.block=following(this.plan,this.block,this.clock())
    this.play()
  }

  pause(){
    if(this.state!=='playing')return
    this.serial++
    this.heldAt=this.clock()
    this.state='paused'
    if(this.style.spotify)void this.spotify?.pause()
    this.deck.media?.pause()
    this.notify()
  }

  private releaseClock(){
    if(this.plan.mode==='blocks'){
      const delta=this.clock()-this.heldAt
      this.block={...this.block,from:this.block.from+delta,end:this.block.end+delta,planned:this.block.planned+delta}
    }
  }
  resume(){
    if(this.state!=='paused' && this.state!=='error')return
    this.releaseClock()
    if(this.clock()>=this.block.end && this.style.set)this.rotate()
    else this.play()
  }
  async stop(){
    const external=this.style.spotify && this.state!=='scheduled'
    this.serial++
    this.state='stopped'
    this.decks.forEach(destroy)
    if(external)await this.spotify?.pause()
    this.notify()
  }
}
