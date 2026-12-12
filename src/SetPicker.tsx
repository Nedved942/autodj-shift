import {useState} from 'react'
import {Bookmark,Trash2,X} from 'lucide-react'
import {embed,provider,savedSets,storeSets,validURL,type SavedSet} from './links.ts'

export function SetPicker({current,select,close}:{current?:SavedSet;select:(s:SavedSet)=>void;close:()=>void}){
  const [list,update]=useState(savedSets)
  const [url,setURL]=useState(current?.url??'')
  const [name,setName]=useState(current?.name??'')
  const [msg,message]=useState('')
  const raw=url.trim(),valid=validURL(raw),service=provider(raw)
  const fallback=valid?new URL(raw).pathname.split('/').filter(Boolean).at(-1)?.replace(/[-_]/g,' ')||new URL(raw).hostname:''
  const item={url:raw,name:name.trim()||fallback.slice(0,100)}
  function write(items:SavedSet[],text:string){
    if(!storeSets(items)){message('Nie udało się zapisać listy na tym urządzeniu.');return}
    update(items)
    message(text)
  }
  return <div className="setpicker stack">
    <div className="row"><h2>Set z linku</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <label>Link do nagrania<input autoFocus type="url" autoComplete="off" placeholder="Wklej adres SoundCloud lub Mixcloud" value={url}
      onChange={e=>{setURL(e.target.value);message('')}}/></label>
    <label>Nazwa na liście<input maxLength={100} value={name} placeholder={fallback||'Opcjonalnie, np. Zouk · sobota'} onChange={e=>{setName(e.target.value);message('')}}/></label>
    <small>{!raw?'Linki zapisujesz na tym urządzeniu.':!valid?'Wpisz poprawny adres http lub https.':embed(raw)?service+' · set z pauzą i wznowieniem':'Możesz zapisać adres. Do odtwarzania wybierz link do jednego seta z SoundCloud lub Mixcloud.'}</small>
    <div className="row"><button disabled={!valid} onClick={()=>write([item,...list.filter(s=>s.url!==raw)],'Zapisano na tym urządzeniu.')}><Bookmark/>Zapisz link</button>
    <button className="primary" disabled={!embed(raw)} onClick={()=>select(item)}>Użyj seta</button></div>
    {msg&&<small role="status">{msg}</small>}
    {list.length>0&&<><h3>Zapisane sety</h3><div className="bookmarks">{list.map(s=>
      <div key={s.url} className="flex">
        <button className="grow" onClick={()=>{setName(s.name);setURL(s.url);message('')}}><span className="grow"><b className="clip">{s.name}</b>
          <small className="clip">{provider(s.url)||new URL(s.url).hostname}</small></span></button>
        <button aria-label={'Usuń z listy '+s.name} onClick={()=>write(list.filter(x=>x.url!==s.url),'Usunięto z listy. Wybrany plan pozostaje bez zmian.')}><Trash2/></button>
      </div>)}</div></>}
  </div>
}
