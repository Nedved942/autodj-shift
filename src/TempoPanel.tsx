import {useEffect,useRef,useState} from 'react'
import {AudioLines,RotateCcw,X} from 'lucide-react'
import type {Style,Track} from './schedule.ts'
import {keyFor,matching,newTempo,round,validBpm,type Tempo} from './tempo.ts'
import {measure} from './analysis.ts'

export function TempoPanel({style,close,save}:{style:Style;close:()=>void;save:(tempo:Tempo)=>void}){
  const [draft,set]=useState<Tempo>(()=>structuredClone(style.tempo??{...newTempo(),mode:'bpm'}))
  const [progress,show]=useState('')
  const [running,working]=useState(false)
  const [list,switchTab]=useState(false)
  const task=useRef<AbortController|null>(null)
  useEffect(()=>()=>task.current?.abort(),[])
  const active=draft.mode==='bpm'
  const target=draft.target
  const tracks=style.tracks
  const missing=tracks.filter(t=>!draft.bpms[keyFor(t)])
  const limited=tracks.filter(t=>matching(draft,t)?.limited).length
  const invalid=tracks.some(t=>draft.bpms[keyFor(t)]&&!validBpm(draft.bpms[keyFor(t)]))
  const choose=(target:number)=>set({...draft,mode:'bpm',target})
  function edit(t:Track,n:number,factor?:number){
    const key=keyFor(t),bpms={...draft.bpms},factors={...draft.factors}
    if(n)bpms[key]=n
    else delete bpms[key]
    if(factor)factors[key]=factor
    else delete factors[key]
    set({...draft,bpms,factors})
  }
  async function analyze(apply=false){
    if(running)return
    const controller=new AbortController()
    task.current=controller
    working(true)
    const result=structuredClone(draft)
    let found=0
    for(const [i,t] of missing.entries()){
      show('Analiza '+(i+1)+' z '+missing.length+' · '+t.name)
      const single=new AbortController()
      const stop=()=>single.abort()
      controller.signal.addEventListener('abort',stop)
      const timeout=setTimeout(stop,20000)
      const estimate=await measure(t,single.signal).catch(()=>0)
      clearTimeout(timeout)
      controller.signal.removeEventListener('abort',stop)
      if(controller.signal.aborted)break
      if(validBpm(estimate)){result.bpms[keyFor(t)]=estimate;found++}
    }
    working(false)
    set(result)
    show((controller.signal.aborted?'Przerwano. ':'')+'Wykryto BPM dla '+found+' z '+missing.length+' plików.')
    if(apply&&!controller.signal.aborted){
      if(found===missing.length)save(result)
      else switchTab(true)
    }
  }
  return <div className="tempo-panel stack">
    <div className="row"><h2>Tempo · {style.name}</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <div className="switch"><button aria-pressed={!list} onClick={()=>switchTab(false)}>Docelowe BPM</button>
    <button aria-pressed={list} onClick={()=>{switchTab(true);if(missing.length&&!progress)void analyze()}}>Sprawdź utwory</button></div>
    {!list?<><div className="tempo-value">
      <label><input disabled={running} aria-label="Docelowe BPM" type="number" min={30} max={300} step={1} value={target||''}
        onFocus={e=>e.target.select()} onChange={e=>choose(Number(e.target.value))}/> BPM</label>
      <small>{active?'Cel dla całego stylu':'Oryginalne tempo · wpisz BPM lub przesuń suwak'}</small></div>
      <input type="range" min={60} max={85} step={1} aria-label="Suwak BPM" value={Math.max(60,Math.min(85,target))} disabled={running}
        onChange={e=>choose(Number(e.target.value))}/>
      <div className="row"><small>60 BPM</small>
        {active?<button disabled={running} onClick={()=>set({...draft,mode:'original',target:validBpm(target)?target:70})}><RotateCcw/>Oryginalne tempo</button>:
        <button disabled={running} onClick={()=>choose(target)}>Ustaw {target} BPM</button>}<small>85 BPM</small></div>
      <small>Możesz wpisać od 30 do 300 BPM. Program zachowa wysokość dźwięku i zmieni prędkość najwyżej o 20%.</small>
      {active&&!!missing.length&&!running&&<small>Przy zatwierdzeniu program zmierzy brakujące BPM.</small>}</>:
      <>
      <div className="row"><strong>Cel · {target||'—'} BPM{!active?' (podgląd)':''}</strong>
      {!running&&!!missing.length&&<button onClick={()=>analyze()}><AudioLines/>Zmierz brakujące BPM</button>}</div>
      {tracks.length?<div className="bpms">
        <div><small>Utwór</small><small>BPM pliku</small><small>Rytm</small><small>Wynik</small></div>
        {tracks.map(t=>{
          const key=keyFor(t),raw=draft.bpms[key],m=matching(draft,t)
          return <div key={t.path}><span className="clip" title={t.name}>{t.name}
            {m&&m.scale!==1&&<small>{m.automatic?'Auto · ':''}{raw} → {round(m.source)} BPM</small>}</span>
            <input disabled={running} type="number" min={30} max={300} step="0.1" aria-label={'BPM · '+t.name} placeholder="—" value={raw||''} onChange={e=>edit(t,Number(e.target.value),draft.factors?.[key])}/>
            <select disabled={running||!raw} aria-label={'Rytm · '+t.name} value={draft.factors?.[key]??0} onChange={e=>edit(t,raw,Number(e.target.value))}>
              <option value="0">Auto</option><option value="1">×1</option><option value="0.5">÷2</option><option value="2">×2</option>
            </select>
            <small>{m?.review?'Sprawdź rytm':m?<>{m.result} BPM{m.limited&&<b>Limit {m.rate>1?'+':'−'}20%</b>}</>:'Oryginał'}</small>
          </div>
        })}
      </div>:<small>Wybierz nagrania na karcie stylu, aby sprawdzić ich tempo.</small>}
      <small>Auto dopasowuje rytm do celu, np. 140 → 70 BPM lub 60 → 120 BPM. Jeśli automatyczne ÷2 wymaga przyspieszenia o ponad 10%, plik gra w oryginale. Potwierdź ÷2 ręcznie po sprawdzeniu rytmu. Wybierz ×1, aby zachować wpisane BPM. Bez pomiaru plik zagra w oryginale.</small>
      {!active&&<button disabled={running||!validBpm(target)} onClick={()=>choose(target)}>Ustaw {target} BPM</button>}
      </>}
    {progress&&<small role="status" className="clip">{progress}</small>}
    {running&&<button onClick={()=>task.current?.abort()}>Przerwij pomiar</button>}
    {invalid||!validBpm(target)?<small role="alert">Podaj BPM od 30 do 300.</small>:
      active&&!!limited&&<small className="note">Limit ±20% obejmie {limited} z {tracks.length} nagrań.</small>}
    <div className="row"><button onClick={close}>Anuluj</button>
      <button className="primary" disabled={running||invalid||!validBpm(target)}
        onClick={()=>active&&missing.length&&!progress?analyze(true):save(draft)}>Zastosuj tempo</button></div>
  </div>
}
