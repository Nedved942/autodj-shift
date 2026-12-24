import {historyList,clearIssues} from './history.ts'
import {useEffect,useState} from 'react'
import {FolderOpen,X} from 'lucide-react'
import {preferences,standard,writePreferences} from './preferences.ts'
import {chooseFolder,folderPicker,preference,type Folder} from './folders.ts'
import {desktop} from './files.ts'
import type {Plan} from './schedule.ts'

export function Settings({plan,close,save}:{plan:Plan;close:()=>void;save:(fade?:boolean,seconds?:number)=>void}){
  const [issues,showIssues]=useState(historyList)
  const [pref,set]=useState(preferences)
  const [folders,update]=useState<(Folder|undefined)[]>([])
  const [changes,mark]=useState<number[]>([])
  const [error,warn]=useState('')
  const [busy,wait]=useState(true)
  useEffect(()=>{
    let active=true
    Promise.all([preference(0),preference(1)]).then(f=>{if(active)update(f)})
      .catch(()=>warn('Nie udało się odczytać folderów.')).finally(()=>{if(active)wait(false)})
    return ()=>{active=false}
  },[])
  function replace(i:number,dir?:Folder){
    const changed=folders.slice();changed[i]=dir;update(changed)
    if(!changes.includes(i))mark([...changes,i])
  }
  async function pick(i:number){
    try{
      const dir=await chooseFolder(i,folders[i])
      if(dir)replace(i,dir)
    }catch(e){if((e as Error).name!=='AbortError')warn('Brak dostępu do folderu. Wskaż go na karcie stylu.')}
  }
  async function commit(){
    if(!pref.minutes.every(n=>Number.isInteger(n)&&n>=1&&n<=180)){warn('Ustaw od 1 do 180 minut dla każdego stylu.');return}
    wait(true)
    try{
      for(const i of changes)await preference(i,folders[i]??null)
      const before=preferences()
      writePreferences(pref)
      if(before.fade!==pref.fade||before.fadeSeconds!==pref.fadeSeconds)save(pref.fade,pref.fadeSeconds)
      else save()
    }catch{warn('Nie udało się zapisać wszystkich ustawień. Sprawdź dostęp do pamięci na tym urządzeniu.')}
    finally{wait(false)}
  }
  return <div className="settings stack">
    <div className="row"><h2>Ustawienia</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <label className="fade"><input type="checkbox" checked={pref.recall} onChange={e=>set({...pref,recall:e.target.checked})}/>Po otwarciu przywracaj ostatnio uruchomiony plan</label>
    <label className="fade"><input type="checkbox" checked={pref.expanded} onChange={e=>set({...pref,expanded:e.target.checked})}/>Pokaż oś czasu od razu w widoku Live</label>
    <label className="fade"><input type="checkbox" checked={!!pref.fallback} onChange={e=>set({...pref,fallback:e.target.checked})}/>Po awarii całej kolejki lub seta z linku przejdź do drugiego stylu</label>
    <details className="sound-options"><summary>Dźwięk plików lokalnych</summary>
      <div className="stack">
        <label className="fade"><input type="checkbox" checked={!!pref.normalize} onChange={e=>set({...pref,normalize:e.target.checked})}/>Wyrównuj głośność nagrań</label>
        <small>Program ściszy głośniejsze pliki. Analiza przed startem potrwa dłużej. Limit to 12 minut i 100 MiB na plik.</small>
        <label className="row">Przejścia między piosenkami
          <select value={pref.songFade??0} onChange={e=>set({...pref,songFade:Number(e.target.value)})}>
            <option value="0">Wyłączone</option>
            {[1,2,3,4].map(n=><option key={n} value={n}>{n} s</option>)}
          </select>
        </label>
        <small>Piosenka łagodnie cichnie do końca, a kolejna stopniowo nabiera głośności. Sety mają osobne ustawienie w planie.</small>
      </div>
    </details>
    <section className="stack">
      <h3>Nowa impreza</h3>
      <div className="row">{pref.minutes.map((n,i)=><label key={i}>Styl {i+1} <input type="number" aria-label={'Domyślne minuty '+(i+1)} min={1} max={180} value={n||''}
        onChange={e=>{const minutes:[number,number]=[...pref.minutes];minutes[i]=Number(e.target.value);set({...pref,minutes})}}/> min</label>)}</div>
      <div className="row"><label className="fade"><input type="checkbox" checked={pref.fade} onChange={e=>set({...pref,fade:e.target.checked})}/>Wyciszaj sety</label>
        <label className="fade-slider"><input aria-label="Domyślny czas przejścia" type="range" min={1} max={8} value={pref.fadeSeconds} onChange={e=>set({...pref,fadeSeconds:Number(e.target.value)})}/><output>{pref.fadeSeconds} s</output></label></div>
      <small>Minuty dotyczą nowych planów. Zmiana domyślnego przejścia obejmie też bieżący formularz.</small>
    </section>
    <section className="stack"><h3>Domyślne foldery</h3>
      {folderPicker?plan.styles.map((s,i)=><div className="flex" key={i}>
        <div className="grow"><strong className="clip">{s.name||'Styl '+(i+1)}</strong>
          <small className="clip" title={folders[i]?.path}>{folders[i]?.path||folders[i]?.name||'Brak folderu'}</small></div>
        <button disabled={busy} onClick={()=>pick(i)} aria-label={'Wybierz folder '+(i+1)}><FolderOpen/>Wybierz</button>
        {folders[i]&&<button disabled={busy} aria-label={'Zapomnij folder '+(i+1)} onClick={()=>replace(i)}><X/></button>}
      </div>):<small>Ta przeglądarka wymaga ręcznego wyboru folderu.</small>}
      <small>Foldery są przypisane do kart we wszystkich profilach. Zmiana skrótu zachowuje obecną kolejkę.</small>
    </section>
    <details><summary>Historia błędów ({issues.length})</summary>
      {issues.length?<><ol className="issues">{issues.map((s,i)=><li key={i}>{s}</li>)}</ol>
        <button onClick={()=>{clearIssues();showIssues([])}}>Wyczyść historię</button></>:<small>Brak zarejestrowanych problemów.</small>}
    </details>
    <small>AutoDJ Shift 0.7.0 · {desktop?'Windows':'Przeglądarka'} · Aktualizacje ręczne</small>
    {error&&<small role="alert">{error}</small>}
    <div className="row"><button onClick={()=>set(standard())}>Przywróć preferencje</button>
    <button className="primary" disabled={busy} onClick={commit}>Zapisz ustawienia</button></div>
  </div>
}
