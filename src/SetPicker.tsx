import {useEffect,useRef,useState} from 'react'
import {Bookmark,Search,Star,Trash2,X} from 'lucide-react'
import {embed,provider,savedSets,storeSets,validURL,type SavedSet} from './links.ts'
import {artwork,filtered,lookup,playTime,positionOf,remember} from './library.ts'

export function Cover({link}:{link:SavedSet}){
  const src=artwork(link.cover)
  const [failed,hide]=useState('')
  return src&&failed!==src?<img loading="lazy" referrerPolicy="no-referrer" alt="" className="cover" src={src} onError={()=>hide(src)}/>:null
}

export function SetPicker({current,select,close,side}:{current?:SavedSet;select:(s:SavedSet)=>void;close:()=>void;side:number}){
  const [list,update]=useState(savedSets)
  const [url,setURL]=useState(current?.url??'')
  const [name,setName]=useState(current?.name??'')
  const [meta,setMeta]=useState(current)
  const [msg,message]=useState('')
  const [query,search]=useState('')
  const [stars,onlyStars]=useState(false)
  const [pending,wait]=useState(false)
  const job=useRef<AbortController|null>(null)
  useEffect(()=>()=>job.current?.abort(),[])
  const raw=url.trim(),valid=validURL(raw),service=provider(raw)
  const fallback=valid?new URL(raw).pathname.split('/').filter(Boolean).at(-1)?.replace(/[-_]/g,' ')||new URL(raw).hostname:''
  const saved=list.find(s=>s.url===raw)
  const item:SavedSet={...meta,url:raw,name:name.trim()||fallback.slice(0,100),favorite:!!saved?.favorite}
  const cue=positionOf(raw,side)
  const results=filtered(list,query,stars)
  function change(value:string,s?:SavedSet){
    job.current?.abort();job.current=null;wait(false)
    setName(s?.name??'');setURL(value);setMeta(s);message('')
  }
  async function check(){
    const controller=new AbortController()
    job.current=controller;wait(true);message('')
    const timeout=setTimeout(()=>controller.abort(),20000)
    try{
      const data=await lookup(raw,controller.signal)
      if(job.current!==controller||controller.signal.aborted)return
      setMeta({...data,url:raw})
      setName(old=>old.trim()||data.name)
      message('Pobrano dane nagrania. Dostępność odtwarzania sprawdzisz przy starcie.')
    }catch{
      if(job.current===controller)message('Brak danych z serwisu. Możesz wpisać nazwę ręcznie i spróbować odtworzyć set.')
    }finally{clearTimeout(timeout);if(job.current===controller)wait(false)}
  }
  function write(items:SavedSet[],text:string){
    if(!storeSets(items)){message('Nie udało się zapisać listy na tym urządzeniu.');return}
    update(items);message(text)
  }
  return <div className="setpicker stack">
    <div className="row"><h2>Set z linku</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <div className="flex url-entry"><label className="grow">Link do nagrania<input autoFocus type="url" autoComplete="off" placeholder="Wklej adres SoundCloud lub Mixcloud" value={url}
      onChange={e=>{const v=e.target.value;change(v,list.find(s=>s.url===v.trim()))}}/></label>
      <button onClick={check} disabled={!embed(raw)||pending}>{pending?'Pobieranie…':'Pobierz opis'}</button>
    </div>
    <div className="flex url-entry">{meta&&<Cover link={meta}/>}<label className="grow">Nazwa na liście<input maxLength={160} value={name} placeholder={fallback||'Opcjonalnie, np. Zouk · sobota'} onChange={e=>{setName(e.target.value);message('')}}/></label></div>
    <small>{!raw?'Linki zapisujesz na tym urządzeniu.':!valid?'Wpisz poprawny adres http lub https.':embed(raw)?
      [service,meta?.artist,meta?.seconds?playTime(meta.seconds):'','„Pobierz opis” wysyła link do serwisu.'].filter(Boolean).join(' · ')
      :'Możesz zapisać adres. Do odtwarzania wybierz link do jednego seta z SoundCloud lub Mixcloud.'}</small>
    {cue>0&&<div className="row cue"><strong>Wznów od {playTime(cue)}</strong>
      <button onClick={()=>{message(remember(raw,side,0)?'Usunięto zapisaną pozycję tego stylu.':'Nie udało się usunąć pozycji.')}}>Od początku</button></div>}
    <div className="row"><button disabled={!valid||pending} onClick={()=>write([item,...list.filter(s=>s.url!==raw)],'Zapisano na tym urządzeniu.')}><Bookmark/>{saved?'Zapisz zmiany':'Zapisz link'}</button>
    <button className="primary" disabled={!embed(raw)||pending} onClick={()=>select(item)}>Użyj seta</button></div>
    {msg&&<small role="status">{msg}</small>}
    {list.length>0&&<><h3>Zapisane sety · {list.length}</h3>
      <div className="flex collection"><Search/><input className="grow" type="search" aria-label="Szukaj w zapisanych setach" placeholder="Tytuł, DJ lub serwis" value={query} onChange={e=>search(e.target.value)}/>
      <button aria-pressed={stars} onClick={()=>onlyStars(!stars)}><Star/>Ulubione</button></div>
      {!results.length&&<small>Brak pasujących setów.</small>}
      <div className="bookmarks">{results.map(s=>{
        const at=positionOf(s.url,side)
        return <div key={s.url} className="flex">
        <button className="grow" onClick={()=>change(s.url,s)}><Cover link={s}/><span className="grow"><b className="clip">{s.name}</b>
          <small className="clip">{[provider(s.url)||new URL(s.url).hostname,at?'od '+playTime(at):'',s.artist].filter(Boolean).join(' · ')}</small></span></button>
        <button aria-pressed={!!s.favorite} aria-label={'Ulubiony · '+s.name} onClick={()=>write(list.map(x=>x.url===s.url?{...x,favorite:!s.favorite}:x),'')}><Star fill={s.favorite?'currentColor':'none'}/></button>
        <button aria-label={'Usuń z listy '+s.name} onClick={()=>write(list.filter(x=>x.url!==s.url),'Usunięto z listy. Wybrany plan pozostaje bez zmian.')}><Trash2/></button>
      </div>})}</div></>}
  </div>
}
