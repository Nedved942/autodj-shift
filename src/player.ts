import {recordIssue} from './history.ts'
import {songEnvelope,type SoundCache} from './sound.ts'
import {rateFor,keyFor,type Tempo} from './tempo.ts'
import {Rotation} from './queue.ts'
import type {Style} from './schedule.ts'
import {SpotifyDeck, type Bridge} from './spotify.ts'
import { first, following, type Block, type Plan } from './schedule.ts'

export type Media = {closed?:boolean;detail?:string;hint?:string;playbackRate?:number;preservesPitch?:boolean;park?:()=>Promise<void>} & Pick<HTMLAudioElement,'currentTime'|'volume'|'duration'|'play'|'pause'|'onended'|'onerror'|'load'|'removeAttribute'>
class Deck {
  media:Media|null=null
  override?:Tempo
  order:Rotation
  level=1
  offset=0
  constructor(style:Style){this.order=new Rotation(style)}
  get index(){return this.order.index}
}
const destroy = (d: Deck) => {
  const a=d.media
  d.media=null
  d.override=undefined
  if (!a) return
  a.onended=null
  a.onerror=null
  if(!a.park)a.pause()
  a.removeAttribute('src')
  a.load()
}

export type ResumeState={
  block:Block
  at:number
  scheduled:boolean
  decks:{position:number;level:number;rotation:ReturnType<Rotation['snapshot']>}[]
}
export class Player {
  sound:SoundCache=new Map()
  normalize=false
  songFade=0
  fallback=false
  notice=''
  bpmNotice=''
  private failed=new Set<string>()
  private swapped=false
  private began=Infinity
  checkpoint():ResumeState{
    return {block:{...this.block},at:this.now,scheduled:this.state==='scheduled',
      decks:this.decks.map(d=>({position:d.media?.currentTime||d.offset,level:d.level,rotation:d.order.snapshot()}))}
  }
  restore(state:ResumeState){
    const now=this.clock(),b=state.block
    for(const [i,d] of this.decks.entries()){
      const saved=state.decks[i]
      d.order.restore(saved.rotation)
      if(saved.position>0&&Number.isFinite(saved.position))d.offset=saved.position
      if(saved.level>=0&&saved.level<=1)d.level=saved.level
    }
    const gap=this.plan.mode==='blocks'?now-state.at:0
    this.block={...b,planned:b.planned+gap,from:b.from+gap,end:b.end+gap}
    if(this.plan.mode!=='blocks'&&now>=b.end){
      if(this.queued)this.advance()
      else this.block=following(this.plan,b,now)
    }
  }
  plan: Plan
  queued: Plan | null = null
  block: Block
  decks:Deck[]
  state: 'scheduled'|'playing'|'paused'|'error'|'switching'|'stopped'='scheduled'
  error=''
  loading=false
  spotify?: SpotifyDeck
  private online?: (link:NonNullable<Plan['styles'][number]['link']>,side:number)=>Media
  private serial=0
  private heldAt=0
  private fadeStart=0
  private create: (path:string)=>Media
  private clock: ()=>number
  private notify: ()=>void

  constructor(plan: Plan,create: (path:string)=>Media,notify:()=>void,clock:()=>number=Date.now,bridge?:Bridge,online?:Player['online']) {
    this.online=online
    this.decks=plan.styles.map(s=>new Deck(s))
    this.plan=plan
    this.clock=clock
    this.create=create
    this.notify=notify
    this.block=first(plan,clock())
    if(bridge)this.spotify=new SpotifyDeck(bridge,clock,()=>this.waiting,()=>{
      if(this.state==='playing'&&this.style.spotify)this.rotate()
    },message=>{
      if(this.state==='stopped')return
      recordIssue(message)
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

  apply(plan:Plan,end:number){
    if(!Number.isFinite(end)||this.state==='switching'||this.state==='stopped')return
    this.queued=plan
    const styles=this.plan.styles.map((s,i)=>({...s,tempo:plan.styles[i].tempo})) as Plan['styles']
    this.plan={...this.plan,styles,fade:plan.fade,fadeSeconds:plan.fadeSeconds}
    this.setRate()
    this.block={...this.block,end}
    this.tick()
    this.notify()
  }

  tick(){
    const now=this.clock()
    if(this.state==='scheduled' && now>=this.block.from){
      if(now>=this.block.end) this.block=following(this.plan,this.block,now)
      this.play()
    }
    if(this.state!=='playing')return
    if(now-this.began>=3000){
      this.failed.clear()
      this.swapped=false
      this.began=Infinity
    }
    if(this.style.spotify){this.spotify?.poll();return}
    if(this.style.set && now>=this.block.end){this.rotate();return}
    this.applyVolume(now)
  }

  setLevel(index:number,value:number){
    if(!Number.isFinite(value))return
    this.decks[index].level=Math.max(0,Math.min(1,value))
    if(index===this.block.side)this.applyVolume(this.now)
    this.notify()
  }

  setTempo(i:number,tempo:Tempo){
    const s=this.plan.styles[i]
    if(!s||s.link||s.spotify||this.state==='stopped')return
    const update=(plan:Plan)=>{
      const styles:Plan['styles']=[...plan.styles]
      styles[i]={...styles[i],tempo}
      return {...plan,styles}
    }
    this.decks[i].override=undefined
    this.plan=update(this.plan)
    if(this.queued){
      const pending=this.queued.styles[i].tempo
      this.queued=update(this.queued)
      const next=this.queued.styles[i]
      // Preserve measurements for files added in an earlier pending edit.
      if(pending){
        const bpms={...tempo.bpms},factors={...tempo.factors}
        const active=new Set(s.tracks.map(keyFor))
        for(const track of next.tracks){
          const key=keyFor(track)
          if(active.has(key))continue
          if(pending.bpms[key])bpms[key]=pending.bpms[key]
          if(pending.factors?.[key])factors[key]=pending.factors[key]
        }
        next.tempo={...tempo,bpms,factors}
      }
    }
    if(i===this.block.side)this.setRate()
    this.notify()
  }

  get effective(){
    return this.deck.override?{...this.style,tempo:this.deck.override}:this.style
  }
  get rate(){return rateFor(this.effective,this.style.tracks[this.deck.index])}

  setTrackTempo(media:Media,tempo?:Tempo){
    if(!media||media!==this.deck.media||this.style.spotify||this.style.link||
       (this.state!=='playing'&&this.state!=='paused'))return
    this.deck.override=tempo
    this.setRate()
    this.notify()
  }

  private setRate(){
    const audio=this.deck.media
    if(!audio||this.style.link||this.style.spotify)return
    audio.preservesPitch=true
    audio.playbackRate=this.rate
  }

  smoothSong(){
    if(this.songFade&&this.state==='playing'&&!this.style.set&&!this.style.link&&!this.style.spotify)
      this.applyVolume(this.now)
  }

  private applyVolume(now:number){
    const audio=this.deck.media
    if(!audio)return
    const ms=(this.plan.fadeSeconds??3)*1000
    const gain=this.plan.fade&&this.style.set?
      Math.max(0,Math.min(1,(now-this.fadeStart)/ms,(this.block.end-now)/ms)):1
    let level=this.deck.level*gain
    if(!this.style.link&&!this.style.spotify){
      const track=this.style.tracks[this.deck.index]
      if(this.normalize)level*=this.sound.get(track.path)?.gain??1
      if(this.songFade&&!this.style.set)
        level*=songEnvelope(audio.currentTime,audio.duration||Infinity,this.rate,this.songFade)
    }
    if(audio.volume!==level)audio.volume=level
  }

  private play(){
    const d=this.deck, file=this.style.tracks[d.index]
    const link=this.style.link
    const token=++this.serial
    this.state='playing'
    this.error=''
    this.loading=!!link
    this.fadeStart=Infinity
    this.began=Infinity
    if(this.style.spotify&&this.spotify){this.spotify.play();this.notify();return}
    const fail=()=>{
      if(token!==this.serial)return
      this.serial++
      this.heldAt=this.clock()
      this.state='error'
      this.loading=false
      this.error=link?d.media?.detail||'Set nie odpowiada. Sprawdź połączenie i dostępność nagrania, potem kliknij Ponów.': 'Nie udało się odtworzyć „'+file.name+'”. Sprawdź dostęp do pliku lub wybierz następny.'
      recordIssue(this.error)
      destroy(d)
      d.offset=0
      if(!link){
        this.failed.add(file.path)
        const available=this.style.tracks.some(t=>!this.failed.has(t.path))
        if(available){
          this.notice='Pominięto niedostępny plik · '+file.name
          const id=this.serial
          queueMicrotask(()=>{
            if(this.serial!==id)return
            for(let k=0;k<this.style.tracks.length*2;k++){
              d.order.advance()
              if(!this.failed.has(this.style.tracks[d.index].path))break
            }
            if(this.clock()>=this.block.end)this.rotate()
            else this.play()
          })
          this.notify()
          return
        }
      }
      if(this.fallback&&!this.swapped&&Number.isFinite(this.block.end)){
        this.swapped=true
        this.notice='Awaria źródła · pominięto styl '+this.style.name
        this.block={...this.block,end:this.clock()}
        this.rotate()
        return
      }
      this.notify()
    }
    try {
      if(d.media?.closed)destroy(d)
      const media=d.media??(link?this.online!(link,this.block.side):this.create(file.path))
      d.media=media
      this.setRate()
      if(!link&&d.offset>0){media.currentTime=d.offset;d.offset=0}
      this.applyVolume(this.clock())
      media.onended=()=>{if(token===this.serial)this.next()}
      media.onerror=fail
      media.play().then(()=>{
        if(token!==this.serial)return
        // The schedule runs on the clock, but buffering must not consume
        // the fade-in. Start raising the volume only once playback starts.
        this.fadeStart=this.clock()
        this.began=this.fadeStart
        this.applyVolume(this.fadeStart)
        if(link){this.loading=false;this.notify()}
      },fail)
    } catch {fail()}
    this.notify()
  }

  previous(){
    if(this.state!=='playing'||this.style.link||this.now>=this.block.end)return
    if(this.style.spotify){this.spotify?.previous();return}
    const d=this.deck
    this.serial++
    destroy(d)
    d.order.previous()
    this.play()
  }

  next(){
    if(this.state!=='playing' && this.state!=='error')return
    if(this.style.spotify){this.spotify?.next();return}
    if(this.state==='error')this.releaseClock()
    const d=this.deck
    this.serial++
    destroy(d)
    if(!this.style.link)d.order.advance()
    if(this.clock()>=this.block.end) this.rotate()
    else this.play()
  }

  get connectionHint(){
    if(this.state!=='playing')return ''
    if(this.style.spotify)return this.spotify?.hint??''
    if(!this.style.link)return ''
    return this.deck.media?.hint||(!navigator.onLine?'Brak internetu · odtwarzanie może się zatrzymać.':'')
  }
  skipUnavailableSet(){
    if(!this.style.link||this.state!=='error'||!Number.isFinite(this.block.end))return
    this.releaseClock()
    this.block={...this.block,end:this.clock()}
    this.rotate()
  }

  private rotate(){
    this.loading=false
    const token=++this.serial
    const media=this.deck.media
    if(media?.park){
      this.state='switching'
      media.onerror=null
      this.notify()
      void media.park().then(()=>{
        if(token===this.serial)this.advance()
      },()=>{
        if(token!==this.serial)return
        destroy(this.deck)
        this.heldAt=this.clock()
        this.state='error'
        this.error='Brak potwierdzenia pauzy. Zamknięto odtwarzacz internetowy. Kliknij Ponów, aby przejść do następnego stylu.'
        recordIssue(this.error)
        this.notify()
      })
      return
    }
    media?.pause()
    this.advance()
  }

  private advance(){
    if(this.queued){
      const nextPlan=this.queued
      for(const [i,style] of this.plan.styles.entries()){
        const next=nextPlan.styles[i]
        const deck=this.decks[i]
        const changed=style.link?.url!==next.link?.url||style.set!==next.set
        const local=!style.link&&!style.spotify
        const reordered=local&&(style.shuffle!==next.shuffle||style.tracks.length!==next.tracks.length||
          style.tracks.some((track,k)=>track.path!==next.tracks[k].path))
        if(changed||reordered){
          const keep=!changed&&deck.media&&style.set?
            next.tracks.findIndex(t=>t.path===style.tracks[deck.index]?.path):-1
          if(keep<0){destroy(deck);deck.offset=0}
          deck.order=new Rotation(next,keep)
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
    this.loading=false
    this.state='paused'
    if(this.style.spotify)void this.spotify?.pause()
    if(this.deck.media?.park){
      const token=this.serial,d=this.deck
      this.deck.media.onerror=null
      this.state='switching'
      void this.deck.media.park().then(()=>{
        if(token!==this.serial)return
        this.state='paused'
        this.notify()
      },()=>{
        if(token!==this.serial)return
        destroy(d)
        this.state='error'
        this.error='Brak potwierdzenia pauzy. Zamknięto set. Ponowienie rozpocznie go od początku.'
        recordIssue(this.error)
        this.notify()
      })
    }else this.deck.media?.pause()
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
    this.failed.clear();this.swapped=false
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
