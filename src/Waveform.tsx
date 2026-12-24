import {useMemo} from 'react'

export function Waveform({peaks,played,name}:{peaks:number[];played:number;name:string}){
  const path=useMemo(()=>{
    const max=Math.max(.001,...peaks)
    return peaks.map((v,i)=>{
      const h=1+19*Math.sqrt(v/max)
      return 'M'+(i*4+2)+' '+(21-h).toFixed(1)+'v'+(2*h).toFixed(1)
    }).join('')
  },[peaks])
  const at=Math.max(0,Math.min(1,played))*100
  return <div className="waveform" role="img" aria-label={'Fala dźwiękowa · '+name}>
    <svg viewBox="0 0 640 42" preserveAspectRatio="none" strokeWidth="2.6" strokeLinecap="round">
      <path d={path} stroke="var(--tone)" opacity=".37"/>
      <path d={path} stroke="var(--tone)" style={{clipPath:'inset(0 '+(100-at)+'% 0 0)'}}/>
    </svg>
    <i style={{left:at+'%'}}/>
  </div>
}
