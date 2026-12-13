import {reconnect} from './transfer.ts'
import {useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,ChevronRight,FolderOpen,GripVertical,ListMusic,Plus,Shuffle,X} from 'lucide-react'
import type {Style,Track} from './schedule.ts'
import {desktop,nativeFiles,webFiles} from './files.ts'
import {extensions,mergeTracks,move,sorted} from './queue.ts'
import {chooseFolder,folderPicker,preference,restoreOrder,scan,type Folder} from './folders.ts'

export function LocalSource({style,index,change}:{style:Style;index:number;change:(s:Style)=>void}){
  const files=useRef<HTMLInputElement>(null)
  const list=useRef<HTMLDialogElement>(null)
  const append=useRef(false)
  const drag=useRef<number|null>(null)
  const [over,setOver]=useState(-1)
  const [message,tell]=useState('')
  const [opened,setOpen]=useState(false)
  const [retry,allowFallback]=useState(false)
  const [busy,working]=useState(false)
  const [saved,remember]=useState<Folder>()
  const [selected,select]=useState<Folder>()
  const {tracks}=style
  const latest=useRef({style,change})
  latest.current={style,change}
  useEffect(()=>{
    let active=true
    preference(index).then(dir=>{if(active)remember(dir)}).catch(()=>{})
    return ()=>{active=false}
  },[index])

  function commit(value:Track[]){
    const {style,change}=latest.current
    change({...style,tracks:value,order:undefined})
  }
  function show(){
    setOpen(true)
    if(list.current&&!list.current.open)list.current.showModal()
  }
  function receive(incoming:Track[],add:boolean,folder?:Folder,skipped=0){
    allowFallback(false)
    const current=latest.current.style
    if(!incoming.length){
      tell('Brak obsługiwanych plików audio. Wybierz inne nagrania.')
      return
    }
    if(!add&&current.order?.[0]?.startsWith('file:')){
      const restored=reconnect(current,incoming)
      if(restored){
        latest.current.change(restored);select(folder);tell('Przywrócono kolejność i BPM profilu.')
        if(folder)show()
        return
      }
      tell('Nie udało się dopasować wszystkich nazw. Wczytano wybrane pliki bez przypisania BPM z profilu.')
      commit(incoming);select(folder)
      if(folder)show()
      return
    }
    const order=current.tracks.length?current.tracks.map(t=>t.identity??t.path):current.order
    if(!desktop&&!add&&!current.tracks.length&&order?.length){
      const available=new Map(incoming.map(t=>[t.identity,t]))
      const matches=order.flatMap(k=>available.get(k)??[])
      if(matches.length===order.length){
        commit(matches);select(folder);tell('Przywrócono zapisaną kolejność.')
        if(folder)show()
        return
      }
      if(matches.length)skipped+=order.length-matches.length
    }
    const next=add?mergeTracks(current.tracks,incoming):folder&&order?restoreOrder(incoming,order):incoming
    tell(skipped?'Pominięto niedostępne elementy ('+skipped+').':add&&next.length===current.tracks.length?'Wszystkie pliki są już w kolejce.':'')
    commit(next)
    if(!add)select(folder)
    if(folder)show()
  }
  async function pick(add:boolean){
    append.current=add
    tell('')
    if(!desktop){files.current?.click();return}
    try{
      const data=await nativeFiles(saved?.path)
      if(data.length)receive(data,add)
    }catch{tell('Nie udało się otworzyć plików. Sprawdź domyślny folder.')}
  }
  function fallback(){
    const input=document.createElement('input')
    input.type='file'
    input.multiple=true
    input.webkitdirectory=true
    input.onchange=()=>{
      if(input.files?.length)receive(sorted(webFiles(input.files),true),false,{name:input.files[0].webkitRelativePath.split('/')[0]})
    }
    input.click()
  }
  async function folder(dir?:Folder){
    tell('')
    if(!folderPicker){fallback();return}
    working(true)
    try{
      const chosen=dir??await chooseFolder(index,saved)
      if(!chosen)return
      const result=await scan(chosen)
      receive(result.tracks,false,chosen,result.skipped)
    }catch(e){
      if((e as Error).name!=='AbortError'){
        if(!desktop)allowFallback(true)
        tell('Brak dostępu do folderu. Wybierz go ponownie lub zmień domyślny folder.')
      }
    }finally{working(false)}
  }
  async function pin(dir:Folder|null){
    try{
      const stored=await preference(index,dir)
      remember(stored)
      if(dir)select(stored)
      tell(dir?'Zapisano domyślny folder dla tego stylu.':'Usunięto domyślny folder.')
    }catch{tell('Nie udało się zapisać ustawienia folderu na tym urządzeniu.')}
  }
  const feedback=busy?'Wczytywanie muzyki…':message
  const sameFolder=saved&&selected&&(selected.path?selected.path===saved.path:selected.handle===saved.handle)
  const info=<>{feedback&&<small role="status" className="folder-status">{feedback}</small>}
    {retry&&<button onClick={fallback}>Wybierz folder ręcznie</button>}</>
  return <>
    <input hidden ref={files} type="file" multiple accept={extensions.map(ext=>'.'+ext).join(',')}
      onChange={e=>{if(e.target.files?.length)receive(webFiles(e.target.files),append.current);e.target.value=''}}/>
    <div className="local">
      <button className="source" disabled={busy} onClick={()=>tracks.length?show():pick(false)}>
        <ListMusic className="color"/><span><b>{tracks.length?tracks[0].name:'Wybierz muzykę'}</b>
        <small>{tracks.length?(style.shuffle?'Losowo':'Kolejka')+' · '+tracks.length+' · edytuj':style.order?.length?'Wskaż ponownie · '+style.order.length+' plików':'Jeden lub kilka plików'}</small></span><ChevronRight/></button>
      {!tracks.length&&<button className="folder" disabled={busy} onClick={()=>folder()}><FolderOpen/>Folder</button>}
      {tracks.length>1&&<button aria-label={'Odtwarzanie losowe · '+style.name} title="Odtwarzanie losowe" className="random" aria-pressed={!!style.shuffle}
        onClick={()=>change({...style,shuffle:!style.shuffle})}><Shuffle/></button>}
    </div>
    {!tracks.length&&saved&&<div className="row defaults"><button disabled={busy} onClick={()=>folder(saved)} title={saved.path||saved.name}>
        <FolderOpen/><span className="clip">Wczytaj domyślny · {saved.name}</span></button>
        <button aria-label="Zapomnij domyślny folder" onClick={()=>pin(null)}><X/></button></div>}
    {!opened&&info}
    <dialog ref={list} className="queue" aria-label={'Kolejka · '+style.name} onClose={()=>{setOpen(false);tell('')}}>
      {opened&&<>
      <div className="row"><h2>Kolejka · {style.name}</h2><button aria-label="Zamknij" onClick={()=>list.current?.close()}><X/></button></div>
      <div className="row ordering">
        <label className="fade"><input type="checkbox" checked={!!style.shuffle} onChange={e=>change({...style,shuffle:e.target.checked})}/>Odtwarzanie losowe</label>
        <button disabled={busy||tracks.length<2} onClick={()=>commit(sorted(tracks))}>Sortuj A–Z</button>
      </div>
      <small>{style.shuffle?'Każdy plik zagra raz na rundę. Wyłącz losowanie, aby wrócić do kolejności z listy.':'Przeciągnij utwór lub użyj strzałek. Po ostatnim utworze lista ruszy od początku.'}</small>
      <ol className="files">{tracks.map((t,i)=><li key={t.path} draggable={!busy}
        className={over===i?'drop':''} onDragStart={e=>{drag.current=i;e.dataTransfer.setData('text/plain',String(i+1));e.dataTransfer.effectAllowed='move'}}
        onDragOver={e=>{if(drag.current!==null){e.preventDefault();setOver(i)}}}
        onDragEnd={()=>{drag.current=null;setOver(-1)}}
        onDrop={e=>{e.preventDefault();if(drag.current!==null)commit(move(tracks,drag.current,i));drag.current=null;setOver(-1)}}>
        <GripVertical/><small>{i+1}</small><span className="clip" title={t.relative||t.name}>{t.name}</span>
        <button disabled={busy||!i} aria-label={'Przenieś wyżej '+t.name} onClick={()=>commit(move(tracks,i,i-1))}><ArrowUp/></button>
        <button disabled={busy||i===tracks.length-1} aria-label={'Przenieś niżej '+t.name} onClick={()=>commit(move(tracks,i,i+1))}><ArrowDown/></button>
        <button disabled={busy||tracks.length===1} aria-label={'Usuń '+t.name} onClick={()=>commit(tracks.filter((_,k)=>k!==i))}><X/></button>
      </li>)}</ol>
      <div className="row queue-actions">
        <button disabled={busy} onClick={()=>pick(true)}><Plus/>Dodaj pliki</button>
        <button disabled={busy} onClick={()=>pick(false)}>Zmień pliki</button>
        <button disabled={busy} onClick={()=>folder()}><FolderOpen/>Zmień folder</button>
        <button className="primary" disabled={busy} onClick={()=>list.current?.close()}>Gotowe</button>
      </div>
      {selected&&!sameFolder&&<div className="defaults row"><small className="clip" title={selected.path||selected.name}>{selected.path||selected.name}</small>
        {(selected.path||selected.handle)?<button onClick={()=>pin(selected)}>Ustaw jako domyślny</button>:<small>Przeglądarka wymaga ponownego wyboru folderu.</small>}
      </div>}
      {saved&&<div className="row defaults"><button disabled={busy} onClick={()=>folder(saved)} title={saved.path||saved.name}>
        <FolderOpen/><span className="clip">Wczytaj domyślny · {saved.name}</span></button>
        <button aria-label="Zapomnij domyślny folder" onClick={()=>pin(null)}><X/></button></div>}
      {info}
      </>}
    </dialog>
  </>
}
