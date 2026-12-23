import {embed,provider,type SavedSet} from './links.ts'
import {positionOf,remember,playTime} from './library.ts'
import type {Media} from './player.ts'

// The service runs only in its own iframe. Accept events from this frame
// and origin, and wait for an actual seek before overwriting an old cue.
export class WidgetMedia implements Media {
  currentTime=0
  duration=NaN
  detail=''
  hint=''
  onended:Media['onended']=null
  onerror:Media['onerror']=null
  private node=document.createElement('section')
  private frame=document.createElement('iframe')
  private service:string
  private origin:string
  private url:string
  private side:number
  private ready=false
  private active=false
  private stopped=true
  private disposed=false
  private gain=1
  private seq=0
  private timer=0
  private pauseTimer=0
  private health=0
  private lastProgress=0
  private confirm?:(ok:boolean)=>void
  private playResult?:(ok:boolean)=>void
  private checkId=0
  private playSent=false
  private target=0
  private durationId=0
  private seekId=0
  private seekTimer=0
  private saved=0
  private ended=false
  private writable=true

  constructor(link:SavedSet,side:number){
    const src=embed(link.url)
    this.url=link.url;this.side=side
    this.saved=this.target=positionOf(link.url,side)
    this.origin=new URL(src).origin
    this.service=provider(link.url)
    this.node.className='webdeck'
    const title=document.createElement('small')
    title.textContent=this.service+' · '+link.name
    this.frame.title=this.service+' · '+link.name
    this.frame.allow='autoplay'
    this.frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups')
    this.frame.src=src
    this.frame.height=this.mix?'80':'166'
    this.node.append(title,this.frame)
    window.addEventListener('message',this.receive)
    window.addEventListener('pagehide',this.persist)
    document.getElementById('widgets')!.append(this.node)
  }

  get closed(){return this.disposed}
  private get mix(){return this.service==='Mixcloud'}
  get volume(){return this.gain}
  set volume(v:number){
    if(v===this.gain)return
    this.gain=v
    if(this.ready&&!this.mix&&!this.target)this.send('setVolume',Math.round(100*v))
  }
  private persist=()=>{
    if(!this.writable||this.target||this.ended||this.currentTime<1||Math.floor(this.currentTime)===this.saved)return
    this.saved=Math.floor(this.currentTime)
    if(!remember(this.url,this.side,this.saved)){
      this.writable=false
      this.hint='Brak miejsca na zapis pozycji seta.'
    }
  }
  private post(data:object){
    this.frame.contentWindow?.postMessage(JSON.stringify(data),this.origin)
  }
  private send(method:string,value:unknown=null){
    if(this.mix){
      this.post({type:'method',data:{methodId:++this.seq,methodName:method,args:value===null?[]:[value]}})
    }else this.post({method,value})
  }
  private rejected=()=>this.failure(this.service+' nie potwierdził przewinięcia do '+playTime(this.target)+'. Spróbuj ponownie lub wybierz „Od początku”.')
  private seek(){
    if(!this.target||this.seekTimer)return
    this.seekTimer=window.setTimeout(this.rejected,12000)
    if(this.mix){
      this.send('seek',this.target)
      this.seekId=this.seq
    }else this.send('seekTo',this.target*1000)
  }
  private start(){
    if(!this.active||!this.ready||this.playSent)return
    this.playSent=true
    if(this.target)this.hint='Wracam do '+playTime(this.target)
    if(this.mix&&this.target){this.seek();return}
    if(!this.mix)this.send('setVolume',this.target?0:Math.round(100*this.gain))
    this.stopped=false
    this.send('play')
  }
  private receive=(event:MessageEvent)=>{
    if(this.disposed||event.source!==this.frame.contentWindow||event.origin!==this.origin)return
    let m
    try {m=typeof event.data==='string'?JSON.parse(event.data):event.data}catch{return}
    if(!m||typeof m!=='object')return
    if(this.mix&&m.mixcloud!=='playerWidget')return
    if(this.mix&&m.type==='ready'){this.post({type:'getApi'});return}
    if(this.mix?m.type==='api':m.method==='ready'){
      if(this.ready)return
      this.ready=true
      if(!this.mix){
        for(const name of ['play','pause','playProgress','finish','error'])this.send('addEventListener',name)
        this.send('getDuration')
      }else{this.send('getDuration');this.durationId=this.seq}
      this.start()
      return
    }
    if(this.mix&&m.type==='methodResponse'){
      if(this.durationId&&m.data?.methodId===this.durationId&&Number.isFinite(m.data.value)&&m.data.value>0)this.duration=m.data.value
      if(this.seekId&&m.data?.methodId===this.seekId&&this.active){
        this.seekId=0
        if(m.data.value!==true){this.rejected();return}
        this.stopped=false
        this.send('play')
      }
      if(this.checkId&&m.data?.methodId===this.checkId&&m.data?.value===true&&!this.active)this.paused()
      return
    }
    const name=this.mix?m.data?.eventName:m.method
    if(name==='getDuration'&&typeof m.value==='number')this.duration=m.value/1000
    if(name==='isPaused'&&m.value===true&&!this.active)this.paused()
    if(name==='error'){this.failure();return}
    if(name==='pause'){
      if(!this.active)this.paused()
      else if(this.health)this.failure('Set został wstrzymany w serwisie. Kliknij Ponów, aby wrócić do muzyki.')
      return
    }
    if(name==='finish'||name==='ended'){
      if(this.active){
        this.ended=true
        remember(this.url,this.side,0)
        this.onended?.call(this.frame,new Event('ended'))
      }else this.paused()
      return
    }
    if(name!=='play'&&name!=='playProgress'&&name!=='progress')return
    const pos=this.mix?m.data?.args?.[0]:m.value?.currentPosition/1000
    const dur=this.mix?m.data?.args?.[1]:undefined
    if(Number.isFinite(dur)&&dur>0)this.duration=dur
    if(!this.active){
      if(name==='play')this.send('pause')
      return
    }
    if(this.target){
      if(!this.mix)this.seek()
      if(this.seekId||!Number.isFinite(pos)||pos<this.target-1||pos>this.target+15)return
      clearTimeout(this.seekTimer);this.seekTimer=0
      this.target=0;this.hint=''
      if(!this.mix)this.send('setVolume',Math.round(100*this.gain))
    }
    if(!this.health)this.lastProgress=Date.now()
    if(Number.isFinite(pos)&&pos>=0&&pos!==this.currentTime){
      this.currentTime=pos
      this.lastProgress=Date.now()
      if(this.writable)this.hint=''
      if(Math.abs(pos-this.saved)>=3)this.persist()
    }
    this.playResult?.(true)
    if(!this.health)this.health=window.setInterval(()=>{
      const silence=Date.now()-this.lastProgress
      if(silence>22000)this.failure('Set przestał odpowiadać. Sprawdź połączenie i kliknij Ponów.')
      else if(silence>5500)this.hint=navigator.onLine?'Buforowanie · czekam na sygnał z serwisu':'Brak internetu · czekam na połączenie'
    },1500)
  }
  private failure(message=''){
    if(this.disposed)return
    this.detail=message
    const error=this.onerror
    this.dispose()
    error?.call(this.frame,new Event('error'))
  }
  play(){
    this.active=true
    this.node.inert=false
    this.node.classList.remove('idle')
    this.confirm?.(false)
    this.playResult?.(false)
    return new Promise<void>((resolve,reject)=>{
      this.playResult=ok=>{
        clearTimeout(this.timer)
        this.playResult=undefined
        if(ok)resolve()
        else reject(Error('Brak potwierdzenia odtwarzania'))
      }
      this.timer=window.setTimeout(()=>this.failure(),35000)
      this.start()
    })
  }
  private paused(){
    this.stopped=true
    this.confirm?.(true)
  }
  park(){
    this.persist()
    this.active=false
    this.playSent=false
    this.seekId=0;clearTimeout(this.seekTimer);this.seekTimer=0
    this.node.inert=true
    this.node.classList.add('idle')
    this.playResult?.(false)
    clearInterval(this.health)
    this.health=0
    if(this.stopped||this.disposed)return Promise.resolve()
    return new Promise<void>((resolve,reject)=>{
      this.confirm?.(false)
      this.confirm=ok=>{
        clearTimeout(this.pauseTimer)
        this.confirm=undefined
        if(ok)resolve()
        else reject(Error('Brak potwierdzenia pauzy'))
      }
      this.send('pause')
      this.pauseTimer=window.setTimeout(()=>{
        this.send(this.mix?'getIsPaused':'isPaused')
        this.checkId=this.seq
        this.pauseTimer=window.setTimeout(()=>this.confirm?.(false),2500)
      },500)
    })
  }
  pause(){void this.park().catch(()=>{if(!this.active)this.failure()})}
  private dispose(){
    if(this.disposed)return
    this.persist()
    this.disposed=true
    this.active=false
    clearTimeout(this.seekTimer)
    clearInterval(this.health)
    this.playResult?.(false)
    this.confirm?.(false)
    window.removeEventListener('pagehide',this.persist)
    window.removeEventListener('message',this.receive)
    this.node.remove()
  }
  removeAttribute(){this.dispose()}
  load(){}
}
