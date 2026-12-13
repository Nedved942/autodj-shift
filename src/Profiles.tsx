import {exportProfile,importProfile} from './transfer.ts'
import {useRef,useState} from 'react'
import {Download,FolderOpen,Plus,Save,Trash2,Upload,X} from 'lucide-react'
import {blankPlan,deserializePlan,desktop,profiles,saveProfile,storeProfiles,type Profile} from './files.ts'
import {validate,type Plan} from './schedule.ts'

type Pending={action:'save'|'delete'|'new';name:string}
export function Profiles({plan,current,load,close,saved}:{
  plan:Plan; current:string; load:(p:Plan,name:string)=>void; close:()=>void;saved:(name:string)=>void
}){
  const [name,edit]=useState(current)
  const [error,warn]=useState('')
  const [pending,ask]=useState<Pending>()
  const [items,set]=useState<Profile[]|null>(()=>{try{return profiles()}catch{return null}})
  const input=useRef<HTMLInputElement>(null)
  const [notice,info]=useState('')
  async function receive(file:File){
    try{
      const item=await importProfile(file)
      const all=profiles()
      const base=item.name
      let i=2
      while(all.some(p=>p.name.toLowerCase()===item.name.toLowerCase()))item.name=base.slice(0,46)+' ('+(i++)+')'
      const next=[item,...all]
      storeProfiles(next);set(next);ask(undefined);warn('')
      info('Zaimportowano „'+item.name+'”. Wczytaj profil i wskaż pliki na tym komputerze.')
    }catch{warn('Nie udało się zaimportować profilu. Wybierz plik JSON wyeksportowany z AutoDJ Shift.')}
  }
  const title=name.trim()
  const conflict=items?.some(p=>p.name.toLowerCase()===title.toLowerCase())
  function commit({action,name}:Pending){
    ask(undefined)
    try{
      if(action==='new'){load(blankPlan(),'');return}
      if(action==='delete'){
        const remaining=profiles().filter(i=>i.name!==name)
        storeProfiles(remaining);set(remaining)
        if(current===name)saved('')
        if(title===name)edit('')
        return
      }
      const problem=validate(plan,false)
      if(problem){warn(problem);return}
      saveProfile(name,plan);saved(name);close()
    }catch{warn('Nie udało się zapisać profili. Sprawdź dostępne miejsce na urządzeniu.')}
  }
  return <div className="profiles stack">
    <div className="row"><h2>Profile imprez</h2><button aria-label="Zamknij profile" onClick={close}><X/></button></div>
    <div className="flex profile-name">
      <input className="grow" aria-label="Nazwa profilu" placeholder="Np. Piątek · Bachata i Zouk" maxLength={54} value={name}
        onChange={e=>{edit(e.target.value);ask(undefined);warn('')}}/>
      <button className="primary" disabled={!title||!items} onClick={()=>conflict?ask({action:'save',name:title}):commit({action:'save',name:title})}>
        <Save/>{conflict?'Aktualizuj':'Zapisz profil'}</button>
    </div>
    <small>Profil zapisuje bieżący plan na tym urządzeniu. {desktop?'Zachowuje ścieżki do muzyki.':'Po ponownym otwarciu strony wskaż pliki lub folder.'}</small>
    {pending&&<div className="confirm-box stack">
      <strong>{pending.action==='delete'?'Usunąć profil „'+pending.name+'”?':pending.action==='new'?'Zastąpić bieżący plan nową imprezą?':'Nadpisać profil „'+pending.name+'”?'}</strong>
      <div className="row"><button onClick={()=>ask(undefined)}>Anuluj</button>
      <button onClick={()=>commit(pending)}>{pending.action==='delete'?'Usuń profil':pending.action==='new'?'Utwórz nową':'Nadpisz'}</button></div>
    </div>}
    <input hidden ref={input} type="file" accept=".json" onChange={e=>{
      const file=e.target.files?.[0];e.target.value='';if(file)void receive(file)
    }}/>
    {notice&&<small role="status">{notice}</small>}
    {error&&<small role="alert">{error}</small>}
    {items===null?<small role="alert">Nie można odczytać zapisanych profili.</small>:
      items.length?<div className="profile-list">{items.map(item=><div key={item.name} className="flex">
        <div className="grow"><b className="clip">{item.name}</b>
          <small className="clip">{item.plan.styles.map(s=>s.name).join(' / ')} · {item.plan.mode==='fixed'?'Konkretne godziny':item.plan.styles.map(s=>s.minutes).join(' / ')+' min'}</small>
        </div>
        <button aria-label={'Wczytaj profil '+item.name} onClick={()=>{
          try{load(deserializePlan(item.plan),item.name)}catch{warn('Nie udało się odczytać tego profilu.')}
        }}><FolderOpen/>Wczytaj</button>
        <button aria-label={'Eksportuj profil '+item.name} title="Eksportuj profil" onClick={()=>exportProfile(item).catch(()=>warn('Nie udało się wyeksportować profilu.'))}><Download/></button>
        <button aria-label={'Usuń profil '+item.name} onClick={()=>ask({action:'delete',name:item.name})}><Trash2/></button>
      </div>)}</div>:<small>Wpisz nazwę i zapisz pierwszy profil. Możesz też zapisać sam harmonogram przed wyborem muzyki.</small>}
    <small>Eksport JSON zawiera nazwy plików i linki do setów. Nagrania przenieś osobno.</small>
    <div className="row"><button onClick={()=>ask({action:'new',name:''})}><Plus/>Nowa impreza</button><button onClick={()=>input.current?.click()}><Upload/>Importuj</button><button onClick={close}>Zamknij</button></div>
  </div>
}
