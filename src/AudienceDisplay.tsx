import {useLayoutEffect,useRef} from 'react'
import {ArrowRight,AudioLines} from 'lucide-react'
import {Ribbon} from './Ribbon.tsx'

export type Screen={side:number;style:string;next:string;plan:string;time:string;title:string;status:string;progress:number}

// Fit custom style names on resize or font load, independently of clock ticks.
function Name({name,primary=false}:{name:string;primary?:boolean}){
  const box=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const node=box.current!,text=node.firstElementChild as HTMLElement
    function fit(){
      text.style.fontSize=''
      text.style.transform=''
      const available=node.clientWidth
      if(!available||text.offsetWidth<=available)return
      text.style.fontSize=(available/text.offsetWidth*99)+'%'
      // Font hinting can round each glyph up on very small screens.
      const width=text.getBoundingClientRect().width
      if(width>available)text.style.transform='scaleX('+available/width+')'
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(node,{box:'border-box'})
    document.fonts.ready.then(()=>{if(node.isConnected)fit()})
    return ()=>observer.disconnect()
  },[name])
  return <div ref={box} className={primary?'aud-style':'aud-next-name'}><b>{name}</b></div>
}

export function AudienceDisplay({screen,fullscreen}:{screen:Screen;fullscreen:()=>void}){
  const {style,next,side,status,title,plan,time,progress}=screen
  const value=Math.min(100,Math.max(0,progress))
  return <div className="audience" data-i={side} onDoubleClick={fullscreen}>
    <Ribbon/>
    <div className="aud-copy">
      <div className="aud-on"><AudioLines aria-hidden="true"/>{status}</div>
      <Name name={style} primary/>
      <div className="aud-next" data-long={next.length>9}>{next?<><span><ArrowRight aria-hidden="true"/>Następnie</span>
        <Name name={next}/></>:<span>Gramy do końca imprezy</span>}</div>
    </div>
    <div className="aud-clock" role="timer">
      <svg key={side+title} viewBox="0 0 220 220" fill="none" strokeWidth="7" aria-hidden="true">
        <circle cx="110" cy="110" r="102" stroke="#2b3041"/>
        <circle className="aud-arc" cx="110" cy="110" r="102" stroke="var(--accent)" pathLength="100"
          strokeLinecap="round" strokeDasharray="100" strokeDashoffset={100-value} opacity={value>0?1:0}/>
      </svg>
      <span>{title}</span>
      <strong className={time.length>5?'wide-time':''}>{time}</strong>
      {plan&&<small>{plan}</small>}
    </div>
  </div>
}
