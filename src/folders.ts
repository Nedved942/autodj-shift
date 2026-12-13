import {open} from '@tauri-apps/plugin-dialog'
import {readDir} from '@tauri-apps/plugin-fs'
import {desktop,webTrack} from './files.ts'
import {isAudio,sorted} from './queue.ts'
import type {Track} from './schedule.ts'

type Handle=FileSystemDirectoryHandle & {
  requestPermission:(options:{mode:'read'})=>Promise<PermissionState>
  values:()=>AsyncIterableIterator<FileSystemFileHandle|Handle>
}
type Picker=(options:{id:string;mode:'read';startIn?:Handle})=>Promise<Handle>
export type Folder={name:string;path?:string;handle?:Handle}
const pickDirectory=(window as Window & {showDirectoryPicker?:Picker}).showDirectoryPicker
export const folderPicker=desktop||!!pickDirectory
const key=(index:number)=>'autodj-shift.dir.'+index

// Store an explicit per-style preference, never the audio itself.
async function directoryDB(index:number,write?:Folder|null):Promise<Folder|undefined>{
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('autodj-shift.folders',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('folders')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      try{
        const tx=db.transaction('folders',write===undefined?'readonly':'readwrite')
        const store=tx.objectStore('folders')
        if(write===null)store.delete(index)
        else if(write)store.put(write,index)
        const result=store.get(index)
        tx.oncomplete=()=>resolve(result.result)
        tx.onabort=()=>reject(tx.error)
      }catch(e){reject(e)}finally{db.close()}
    }
  })
}
export async function preference(index:number,write?:Folder|null):Promise<Folder|undefined>{
  if(!desktop)return pickDirectory?directoryDB(index,write):undefined
  if(write===null)localStorage.removeItem(key(index))
  else if(write?.path)localStorage.setItem(key(index),write.path)
  const path=localStorage.getItem(key(index))
  if(path)return {name:path.split(/[\\/]/).pop()||path,path}
}

export async function chooseFolder(index:number,preferred?:Folder):Promise<Folder|undefined>{
  if(desktop){
    const path=await open({title:'Wybierz folder z muzyką',directory:true,recursive:true,defaultPath:preferred?.path})
    if(path)return {name:path.split(/[\\/]/).pop()||path,path}
  }else if(pickDirectory){
    const handle=await pickDirectory.call(window,{id:'autodj-style-'+index,mode:'read',startIn:preferred?.handle})
    return {name:handle.name,handle}
  }
}

export async function scan(folder:Folder){
  let skipped=0
  const tracks:Track[]=[]
  async function windows(path:string,rel:string){
    const entries=await readDir(path)
    for(const entry of entries){
      if(entry.isSymlink)continue
      const child=path.replace(/[\\/]$/,'')+'\\'+entry.name
      const relative=rel+entry.name
      if(entry.isDirectory){
        try{await windows(child,relative+'/')}catch{skipped++}
      }else if(entry.isFile&&isAudio(entry.name)){
        tracks.push({path:child,name:entry.name,relative})
      }
    }
  }
  async function browser(handle:Handle,rel:string){
    for await(const entry of handle.values()){
      const relative=rel+entry.name
      try{
        if(entry.kind==='directory')await browser(entry as Handle,relative+'/')
        else if(isAudio(entry.name))tracks.push(webTrack(await entry.getFile(),relative))
      }catch{skipped++}
    }
  }
  if(desktop&&folder.path)await windows(folder.path,folder.name+'/')
  else if(folder.handle){
    if(await folder.handle.requestPermission({mode:'read'})!=='granted')throw Error('access')
    await browser(folder.handle,folder.name+'/')
  }else throw Error('folder')
  return {tracks:sorted(tracks,true),skipped}
}

// Reuse the saved order for files that are still present. A rescan adds
// new audio at the end and drops paths that have disappeared.
export function restoreOrder(tracks:Track[],keys:string[]){
  const rank=new Map(keys.map((k,i)=>[k,i]))
  const pos=(t:Track)=>rank.get(t.identity??t.path)??keys.length
  return tracks.slice().sort((a,b)=>pos(a)-pos(b))
}
