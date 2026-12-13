import {useEffect,useRef,useState} from 'react'
import {AudioLines,RotateCcw,X} from 'lucide-react'
import type {Style,Track} from './schedule.ts'
import {allowed,keyFor,newTempo,validBpm,type Tempo} from './tempo.ts'
import {measure} from './analysis.ts'

export function TempoPanel({style,close,save}:{style:Style;close:()=>void;save:(tempo:Tempo)=>void}){
  const [draft,set]=useState<Tempo>(()=>structuredClone(style.tempo??newTempo()))
  const [progress,show]=useState('')
  const [running,working]=useState(false)
  const task=useRef<AbortController|null>(null)
  useEffect(()=>()=>task.current?.abort(),[])
  const ratio=draft.mode==='percent'
  const percent=draft.percent
  const bpm=(t:Track)=>draft.bpms[keyFor(t)]
  const missing=style.tracks.filter(t=>!bpm(t))
  const invalid=style.tracks.some(t=>!!bpm(t)&&!validBpm(bpm(t)))
  const trouble=style.tracks.filter(t=>bpm(t)&&!allowed(draft.target/bpm(t))).length
  function enter(t:Track,n:number){
    set(prev=>{
      const bpms={...prev.bpms}
      if(n)bpms[keyFor(t)]=n
      else delete bpms[keyFor(t)]
      return {...prev,bpms}
    })
  }
  async function analyze(){
    const controller=new AbortController()
    task.current=controller
    working(true)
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
      if(validBpm(estimate)){enter(t,estimate);found++}
    }
    working(false)
    show((controller.signal.aborted?'Przerwano. ':'')+'Wykryto BPM dla '+found+' z '+missing.length+' plików. Sprawdź wartości przed zapisaniem.')
  }
  return <div className="tempo-panel stack">
    <div className="row"><h2>Tempo · {style.name}</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <div className="switch"><button disabled={running} aria-pressed={ratio} onClick={()=>set({...draft,mode:'percent'})}>Zmiana procentowa</button>
    <button disabled={running} aria-pressed={!ratio} onClick={()=>set({...draft,mode:'bpm'})}>Docelowe BPM</button></div>
    {ratio?<><div className="tempo-value"><output>{percent>100?'+':''}{percent-100}%</output><small>{percent}% prędkości oryginału</small></div>
      <input type="range" min={80} max={120} step={1} aria-label="Prędkość w procentach" value={percent}
        onChange={e=>set({...draft,percent:Number(e.target.value)})}/>
      <div className="row"><small>−20%</small><button onClick={()=>set({...draft,percent:100})}><RotateCcw/>Oryginalne tempo</button><small>+20%</small></div>
      <small>Wszystkie lokalne nagrania tego stylu zmienią prędkość o ten sam procent. Korekcja wysokości dźwięku jest włączona.</small></>:
      <>
      <div className="row">
        <label>Cel dla stylu <input aria-label="Docelowe BPM" type="number" min={30} max={300} step="0.1" value={draft.target||''} onChange={e=>set({...draft,target:Number(e.target.value)})}/></label>
        {running?<button onClick={()=>task.current?.abort()}>Przerwij pomiar</button>:
        <button disabled={!missing.length} onClick={analyze}><AudioLines/>Zmierz brakujące BPM</button>}
      </div>
      <small>Wpisz tempo oryginału lub zmierz je na tym urządzeniu. Pomiar jest orientacyjny. Dla setów o zmiennym rytmie wybierz zmianę procentową.</small>
      {progress&&<small className="clip" role="status">{progress}</small>}
      {style.tracks.length?<div className="bpms">
        <div><small>Plik lokalny</small><small>BPM pliku</small><small>Zmiana</small></div>
        {style.tracks.map(t=>{
          const speed=draft.target/bpm(t)
          const delta=Math.round((speed-1)*1000)/10
          return <div key={t.path}><span className="clip" title={t.name}>{t.name}</span>
            <input disabled={running} type="number" min={30} max={300} step="0.1" aria-label={'BPM · '+t.name} placeholder="—" value={bpm(t)||''} onChange={e=>enter(t,Number(e.target.value))}/>
            <small>{allowed(speed)?(delta>0?'+':'')+delta+'%':'Oryginał'}</small>
          </div>
        })}
      </div>:<small>Najpierw wybierz pliki na karcie stylu. Możesz już zapisać cel.</small>}
      {invalid||!validBpm(draft.target)?<small role="alert">Podaj BPM od 30 do 300.</small>:
      !!(trouble+missing.length)&&<small className="note">Bez zmiany tempa · {missing.length+trouble} z {style.tracks.length}. Brak BPM lub różnica przekracza ±20%. Długie nagrania powyżej 12 minut wymagają ręcznego wpisu.</small>}
      </>}
    <div className="row"><button onClick={close}>Anuluj</button>
    <button className="primary" disabled={running||(!ratio&&(invalid||!validBpm(draft.target)))} onClick={()=>save({...draft,target:validBpm(draft.target)?draft.target:120})}>Zastosuj tempo</button></div>
  </div>
}
