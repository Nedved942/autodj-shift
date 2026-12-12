import {convertFileSrc,isTauri,invoke} from '@tauri-apps/api/core'
import {open} from '@tauri-apps/plugin-dialog'
import type {Plan,Track} from './schedule.ts'

import {validURL} from './links.ts'
import {serialized,type Snapshot} from './spotify.ts'
export const spotify=serialized(action=>invoke<Snapshot>('spotify',{action}))
export const desktop=isTauri()
export const extensions=['mp3','wav','ogg','m4a','aac','flac','opus','webm']
const storageKey='autodj-shift.plan.v1'
export const defaults:Plan={
  mode:'blocks', times:['22:00','22:20','22:40','23:00'],fade:false,
  styles:[
    {name:'Bachata',minutes:20,set:false,tracks:[]},
    {name:'Zouk',minutes:20,set:true,tracks:[]}
  ]
}

export function readPlan():Plan {
  try {
    const p=JSON.parse(localStorage.getItem(storageKey)??'null')
    if(!p||!['blocks','hybrid','fixed'].includes(p.mode)||p.styles.length!==2||
       !Array.isArray(p.times)||p.times.length<2||p.times.length>48||
       !p.times.every((s:unknown)=>typeof s==='string'))throw Error()
    if(typeof p.firstChange!=='string')delete p.firstChange
    for(const style of p.styles){
      if(style.link && (typeof style.link.name!=='string'||typeof style.link.url!=='string'||!validURL(style.link.url)))delete style.link
      if(typeof style.name!=='string'||!Number.isInteger(style.minutes)||!Array.isArray(style.tracks))throw Error()
      style.spotify=desktop&&style.spotify===true
      if(style.spotify)style.set=false
      style.tracks=desktop?style.tracks.filter((t:Track)=>typeof t.name==='string'&&typeof t.path==='string'&&/^[a-z]:[\\/]/i.test(t.path)):[]
    }
    return p
  } catch {return structuredClone(defaults)}
}
export function savePlan(p:Plan){
  try{
    const copy=structuredClone(p)
    if(!desktop)copy.styles.forEach(s=>s.tracks=[])
    localStorage.setItem(storageKey,JSON.stringify(copy))
    return true
  }catch{return false}
}
export async function nativeFiles(){
  const paths=await open({multiple:true,title:'Wybierz muzykę',filters:[{name:'Pliki audio',extensions}]})
  return (paths??[]).map(path=>({path,name:path.split(/[\\/]/).pop()||path}))
}
export function webFiles(files: FileList){
  return Array.from(files,file=>({name:file.name,path:URL.createObjectURL(file)}))
}
export function createMedia(path:string){
  return new Audio(desktop?convertFileSrc(path):path)
}
