import {embed,provider,type SavedSet} from './links.ts'
import type {Media} from './player.ts'

// Embedded players stay in their own origins. Only accept messages from
// this exact iframe. No provider scripts run in the Tauri application.
export class WidgetMedia implements Media {
  currentTime=0
  duration=NaN
  onended:Media['onended']=null
  onerror:Media['onerror']=null
  private node=document.createElement('section')
  private frame=document.createElement('iframe')
  private service:string
  private origin:string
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

  constructor(link:SavedSet){
    const src=embed(link.url)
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
    document.getElementById('widgets')!.append(this.node)
  }

  private get mix(){return this.service==='Mixcloud'}
  get volume(){return this.gain}
  set volume(v:number){
    if(v===this.gain)return
    this.gain=v
    if(this.ready&&!this.mix)this.send('setVolume',Math.round(100*v))
  }

  private post(data:object){
    this.frame.contentWindow?.postMessage(JSON.stringify(data),this.origin)
  }
  private send(method:string,value:unknown=null){
    if(this.mix){
      this.post({type:'method',data:{methodId:++this.seq,methodName:method,args:[]}})
    }else this.post({method,value})
  }
  private start(){
    if(!this.active||!this.ready||this.playSent)return
    this.playSent=true
    this.stopped=false
    if(!this.mix)this.send('setVolume',Math.round(100*this.gain))
    this.send('play')
  }
  private receive=(event:MessageEvent)=>{
    if(this.disposed||event.source!==this.frame.contentWindow||event.origin!==this.origin)return
    let m
    try {m=JSON.parse(event.data)}catch{return}
    if(!m||typeof m!=='object')return
    if(this.mix && m.mixcloud!=='playerWidget')return
    if(this.mix&&m.type==='ready'){this.post({type:'getApi'});return}
    if(this.mix?m.type==='api':m.method==='ready'){
      this.ready=true
      if(!this.mix){
        for(const name of ['play','pause','playProgress','finish','error'])this.send('addEventListener',name)
        this.send('getDuration')
      }
      this.start()
      return
    }
    if(this.mix&&m.type==='methodResponse'){
      if(m.data?.methodId===this.checkId && m.data?.value===true&&!this.active)this.paused()
      return
    }
    const name=this.mix?m.data?.eventName:m.method
    if(name==='getDuration'&&typeof m.value==='number')this.duration=m.value/1000
    if(name==='isPaused'&&m.value===true&&!this.active)this.paused()
    if(name==='error'){this.failure();return}
    if(name==='pause'){
      if(!this.active)this.paused()
      else if(this.health)this.failure()
      return
    }
    if(name==='finish'||name==='ended'){
      if(this.active)this.onended?.call(this.frame,new Event('ended'))
      else this.paused()
      return
    }
    if(name!=='play'&&name!=='playProgress'&&name!=='progress')return
    const pos=this.mix?m.data?.args?.[0]:m.value?.currentPosition/1000
    const dur=this.mix?m.data?.args?.[1]:undefined
    if(Number.isFinite(dur)&&dur>0)this.duration=dur
    if(Number.isFinite(pos)&&pos>=0)this.currentTime=pos
    if(!this.active){
      if(name==='play')this.send('pause')
      return
    }
    this.lastProgress=Date.now()
    this.playResult?.(true)
    if(!this.health)this.health=window.setInterval(()=>{
      if(Date.now()-this.lastProgress>22000)this.failure()
    },3000)
  }
  private failure(){
    if(this.disposed)return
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
    this.active=false
    this.playSent=false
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
    this.disposed=true
    this.active=false
    clearInterval(this.health)
    this.playResult?.(false)
    this.confirm?.(false)
    window.removeEventListener('message',this.receive)
    this.node.remove()
  }
  removeAttribute(){this.dispose()}
  load(){}
}
