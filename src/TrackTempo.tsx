import {useState} from 'react'
import {RotateCcw,X} from 'lucide-react'
import type {Media,Player} from './player.ts'
import type {Track} from './schedule.ts'
import {keyFor,matching,round,validBpm,type Tempo} from './tempo.ts'

type Props={p:Player;media:Media;track:Track;original:number;close:()=>void}

export function TrackTempo({p,media,track,original,close}:Props){
  const key=keyFor(track),t=p.effective.tempo
  const [raw,setRaw]=useState(t?.bpms[key]||original)
  const [factor,setFactor]=useState(t?.factors?.[key]??0)
  const [target,setTarget]=useState(t?.mode==='bpm'?t.target:raw>=120&&raw<=170?raw/2:raw||72)
  const draft:Tempo={mode:'bpm',target,bpms:{[key]:raw},factors:{[key]:factor}}
  const m=matching(draft,track)
  const apply=(value?:Tempo)=>{p.setTrackTempo(media,value);close()}
  return <div className="tempo-panel stack">
    <div className="row"><h2>Tempo utworu</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <p className="clip">{track.name}</p>
    <div className="row rhythm">
      <label>BPM pliku<input type="number" step=".1" min={30} max={300} value={raw||''} placeholder="Wpisz BPM"
        onChange={e=>setRaw(Number(e.target.value))}/></label>
      <label>Rytm<select aria-label="Rytm" value={factor} onChange={e=>setFactor(Number(e.target.value))}>
        <option value="0">Auto</option><option value="1">×1</option><option value="0.5">÷2</option><option value="2">×2</option>
      </select></label>
    </div>
    <div className="tempo-value"><label><input type="number" aria-label="Cel utworu" min={30} max={300} value={target||''}
      onFocus={e=>e.target.select()} onChange={e=>setTarget(Number(e.target.value))}/> BPM</label>
      <small>Tylko to odtworzenie · kolejne utwory według stylu</small></div>
    <input type="range" min={60} max={85} step={1} aria-label="Suwak BPM utworu" value={Math.max(60,Math.min(85,target))}
      onChange={e=>setTarget(Number(e.target.value))}/>
    <div className="row"><small>60 BPM</small>
      <button onClick={()=>apply({...draft,mode:'original'})}><RotateCcw/>Oryginalne tempo</button><small>85 BPM</small></div>
    <p role="status">{!m?'Podaj BPM pliku i cel od 30 do 300.':m.review?
      'Auto rozpoznało '+round(m.source)+' BPM. Sprawdź rytm i wybierz ÷2 ręcznie, aby przyspieszyć.':
      'Rytm '+round(m.source)+' BPM → '+m.result+' BPM'+(m.limited?' · limit 20%':'')}</p>
    <div className="row"><button onClick={()=>apply()}>Wróć do tempa stylu</button>
      <button className="primary" disabled={!validBpm(raw)||!m||m.review} onClick={()=>apply(draft)}>Zastosuj do utworu</button></div>
  </div>
}
