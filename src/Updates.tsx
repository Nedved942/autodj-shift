import {useEffect,useRef,useState} from 'react'
import {invoke} from '@tauri-apps/api/core'
import {Download,RefreshCw,ShieldCheck} from 'lucide-react'
import {desktop} from './files.ts'
import {version} from '../package.json'

type Options={preview:boolean;auto:boolean;download:boolean}
type Release={version:string;preview:boolean;size:number;digest:string}
type Phase='idle'|'checking'|'current'|'available'|'downloading'|'ready'|'installing'|'error'
const key='autodj-shift.updates.v1'
function options():Options{
  let saved
  try{saved=JSON.parse(localStorage.getItem(key)??'null')}catch{}
  return {preview:saved?.preview!==false,auto:saved?.auto!==false,download:saved?.download===true}
}
export const partyLock=async(active:boolean)=>{
  if(desktop)await invoke('set_party',{active})
}

export function useUpdates(enabled:boolean){
  const [prefs,set]=useState(options)
  const [phase,mark]=useState<Phase>('idle')
  const [release,show]=useState<Release|null>(null)
  const [error,warn]=useState('')
  const [ignored,ignore]=useState('')
  const serial=useRef(0)
  const once=useRef(false)
  const locked=phase==='installing'||phase==='downloading'
  const allowed=desktop&&enabled
  const fail=(e:unknown)=>{warn(typeof e==='string'?e:'Aktualizacja nie powiodła się. Spróbuj ponownie.');mark('error')}
  function change(part:Partial<Options>){
    if(locked)return
    const next={...prefs,...part}
    try{localStorage.setItem(key,JSON.stringify(next))}
    catch{fail('Nie udało się zapisać ustawień aktualizacji.');return}
    serial.current++
    set(next);show(null);mark('idle');ignore('')
  }
  async function download(r:Release){
    if(!allowed||locked)return
    const id=++serial.current
    mark('downloading')
    try{
      await invoke('download_update',{preview:prefs.preview,version:r.version,digest:r.digest})
      if(id===serial.current)mark('ready')
    }catch(e){if(id===serial.current)fail(e)}
  }
  async function check(automatic=false){
    if(!allowed||locked)return
    const id=++serial.current
    show(null);mark('checking')
    try{
      const data=await invoke<Release|null>('check_update',{preview:prefs.preview})
      if(id!==serial.current)return
      show(data)
      mark(data?'available':'current')
      if(data&&automatic&&prefs.download)await download(data)
    }catch(e){if(id===serial.current)fail(e)}
  }
  async function install(){
    if(!allowed||phase!=='ready'||!release)return
    mark('installing')
    try{await invoke('install_update',{version:release.version,digest:release.digest})}
    catch(e){fail(e)}
  }
  useEffect(()=>{
    if(!allowed){serial.current++;show(null);mark('idle');return}
    if(!once.current){
      once.current=true
      if(prefs.auto)void check(true)
    }
    return ()=>{serial.current++}
  },[allowed])
  const notification=allowed&&release&&release.version!==ignored&&['available','ready'].includes(phase)?release:null
  return {prefs,phase,release,locked,change,check,download,install,error,notification,ignore}
}

export function UpdatePanel({updates:u,expanded}:{updates:ReturnType<typeof useUpdates>;expanded:boolean}){
  const {prefs,phase,release,locked}=u
  if(!desktop)return <small>AutoDJ Shift {version} · Przeglądarka · <a target="_blank" rel="noreferrer" href="https://github.com/Nedved942/autodj-shift/releases">Pobierz nowszą wersję</a></small>
  return <details className="updates" open={expanded||undefined}>
    <summary>Aktualizacje · {version}</summary>
    <div className="stack">
      <label className="row">Kanał aktualizacji
        <select disabled={locked} value={prefs.preview?'preview':'stable'} onChange={e=>u.change({preview:e.target.value==='preview'})}>
          <option value="stable">Stabilny</option><option value="preview">Testowy</option>
        </select>
      </label>
      <label className="fade"><input type="checkbox" checked={prefs.auto} disabled={locked} onChange={e=>u.change({auto:e.target.checked})}/>Sprawdzaj przy uruchomieniu</label>
      {prefs.auto&&<label className="fade"><input type="checkbox" checked={prefs.download} disabled={locked} onChange={e=>u.change({download:e.target.checked})}/>Pobieraj w tle przed imprezą</label>}
      <small>{prefs.preview?'Kanał testowy obejmuje również wydania stabilne.':'Tylko wydania stabilne. Zmiana kanału nie cofa wersji.'} Te opcje zapisują się od razu. Sprawdzanie łączy się z GitHubem.</small>
      <div className="row">
        <button disabled={locked||phase==='checking'} onClick={()=>u.check()}><RefreshCw/>Sprawdź teraz</button>
        {release&&phase==='available'&&<button className="primary" onClick={()=>u.download(release)}><Download/>Pobierz {(release.size/1048576).toFixed(1).replace('.',',')} MB</button>}
      </div>
      {phase==='error'?<small role="alert">{u.error}</small>:<div role="status">
        {phase==='checking'?'Sprawdzam dostępne wersje…':phase==='current'?'Brak nowszego wydania dla tego kanału.':
          phase==='downloading'?'Pobieram i sprawdzam instalator…':phase==='installing'?'Otwieram instalator…':
          release?'Wersja '+release.version+' · '+(release.preview?'testowa':'stabilna'):''}
      </div>}
      {phase==='ready'&&<div className="confirm-box stack">
        <strong className="flex"><ShieldCheck/>Suma SHA-256 zgodna z GitHubem</strong>
        <small>Instalacja zamknie AutoDJ Shift. Zapisz zmiany w profilu przed zamknięciem. Rozpoczęcie imprezy usunie pobrany instalator z pamięci.</small>
        <button className="primary" onClick={u.install}>Zamknij i zainstaluj</button>
      </div>}
    </div>
  </details>
}
