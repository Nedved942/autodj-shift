import {useEffect,useRef,useState} from 'react'
import {Monitor} from 'lucide-react'
import {invoke} from '@tauri-apps/api/core'
import {desktop} from './files.ts'

type Screen={side:number;style:string;next:string;plan:string;time:string;title:string;status:string;progress:number}
const channelName=(id:string)=>'autodj-audience-'+id
export const audienceId=desktop?(window as Window & {__AUDIENCE_ID__?:string}).__AUDIENCE_ID__:
  new URLSearchParams(location.hash.slice(1)).get('audience')

export function AudienceButton({screen}:{screen:Screen}){
  const [id]=useState(()=>crypto.randomUUID())
  const popup=useRef<Window|null>(null)
  const [error,warn]=useState('')
  const current=useRef(screen)
  current.current=screen
  useEffect(()=>{
    const channel=desktop?new BroadcastChannel(channelName(id)):null
    let previous='',heartbeat=0
    const send=()=>{
      const child=popup.current
      if(!channel&&(!child||child.closed))return
      const value=JSON.stringify(current.current)
      if(value===previous&&performance.now()-heartbeat<1000)return
      previous=value
      heartbeat=performance.now()
      if(channel)channel.postMessage(current.current)
      else child?.postMessage({id,screen:current.current},location.protocol==='file:'||location.origin==='null'?'*':location.origin)
    }
    const timer=setInterval(send,200)
    function close(){
      if(desktop)void invoke('audience_window',{action:'close',id}).catch(()=>{})
      else popup.current?.close()
    }
    window.addEventListener('pagehide',close)
    return ()=>{clearInterval(timer);channel?.close();window.removeEventListener('pagehide',close);close()}
  },[id])
  async function open(){
    warn('')
    try{
      if(desktop)await invoke('audience_window',{action:'open',id})
      else {
        if(!popup.current||popup.current.closed){
          const url=new URL(location.href)
          url.hash='audience='+id
          popup.current=window.open(url.href,'_blank','popup,width=560,height=330,resizable=yes')
        }
        if(!popup.current)throw Error()
        popup.current.focus()
      }
    }catch{warn(desktop?'Nie udało się otworzyć ekranu. Spróbuj ponownie.':'Zezwól na wyskakujące okna i spróbuj ponownie.')}
  }
  return <><button title="Ekran dla sali" aria-label="Ekran dla sali" onClick={open}><Monitor/><span>Ekran dla sali</span></button>
    {error&&<button className="screen-error" onClick={()=>warn('')}>{error}</button>}</>
}

export function Audience({id}:{id:string}){
  const [screen,set]=useState<Screen>()
  useEffect(()=>{
    document.title='AutoDJ Shift · Ekran dla sali'
    const channel=desktop?new BroadcastChannel(channelName(id)):null
    let last=performance.now()
    const receive=(value:Screen)=>{last=performance.now();set(value)}
    const onMessage=(e:MessageEvent)=>{
      if(window.opener&&e.source===window.opener&&e.data?.id===id)receive(e.data.screen)
    }
    if(channel)channel.onmessage=e=>receive(e.data)
    else window.addEventListener('message',onMessage)
    const timer=setInterval(()=>{if(performance.now()-last>6000)set(undefined)},1000)
    return ()=>{clearInterval(timer);channel?.close();window.removeEventListener('message',onMessage)}
  },[id])
  const fullscreen=()=>{
    if(desktop)void invoke('audience_window',{action:'fullscreen',id}).catch(()=>{})
    else void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})
  }
  if(!screen)return <div className="audience">AutoDJ Shift</div>
  const {style,next,side,status,title,plan,time,progress}=screen
  return <div className="audience" data-i={side} onDoubleClick={fullscreen}>
    <div className="aud-top"><span><i className="dot"/>{status}</span><span>{plan}</span></div>
    <div className="aud-style" style={{fontSize:'min(16vmin,'+Math.min(15,124/style.length)+'vw)'}}>{style}</div>
    <div className="aud-clock"><span>{title}</span><strong>{time}</strong></div>
    <div className="aud-bar"><div style={{width:progress+'%'}}/></div>
    <div className="aud-next" data-i={1-side}>{next?<><span>Następnie</span><b style={{fontSize:'min(9vmin,'+Math.min(9,88/next.length)+'vw)'}}>{next}</b></>:'Gramy do końca imprezy'}</div>
  </div>
}
