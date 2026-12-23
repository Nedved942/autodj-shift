import {newTempo,validBpm} from './tempo.ts'
import {preferences} from './preferences.ts'
import {convertFileSrc,isTauri,invoke} from '@tauri-apps/api/core'
import {open} from '@tauri-apps/plugin-dialog'
import type {Plan,Track} from './schedule.ts'

import {extensions,isAudio} from './queue.ts'
import {validURL} from './links.ts'
import {serialized,type Snapshot} from './spotify.ts'
export const spotify=serialized(action=>invoke<Snapshot>('spotify',{action}))
export const desktop=isTauri()

const storageKey='autodj-shift.plan.v1'
export const defaults:Plan={
  mode:'blocks', times:['22:00','22:20','22:40','23:00'],startSide:0,fade:false,fadeSeconds:3,
  styles:[
    {name:'Bachata',minutes:20,set:false,tracks:[]},
    {name:'Zouk',minutes:20,set:true,tracks:[]}
  ]
}

export function blankPlan(){
  const p=structuredClone(defaults)
  const pref=preferences()
  p.styles.forEach((s,i)=>s.minutes=pref.minutes[i])
  p.fade=pref.fade
  p.fadeSeconds=pref.fadeSeconds
  return p
}

export function deserializePlan(value:unknown):Plan{
  const p=structuredClone(value) as Plan
  if(!p||!['blocks','hybrid','fixed'].includes(p.mode)||!Array.isArray(p.styles)||p.styles.length!==2||
     !Array.isArray(p.times)||p.times.length<2||p.times.length>48||
     !p.times.every(s=>typeof s==='string'))throw Error()
  if(typeof p.firstChange!=='string')delete p.firstChange
  if(typeof p.fadeSeconds!=='number'||!Number.isInteger(p.fadeSeconds)||p.fadeSeconds<1||p.fadeSeconds>8)p.fadeSeconds=3
  p.startSide=p.startSide===1?1:0
  for(const style of p.styles){
    style.shuffle=style.shuffle===true
    if(!Array.isArray(style.order)||!style.order.every(k=>typeof k==='string'))delete style.order
    if(style.link && (typeof style.link.name!=='string'||typeof style.link.url!=='string'||!validURL(style.link.url)))delete style.link
    if(style.link){
      if(typeof style.link.artist!=='string')delete style.link.artist
      if(!Number.isFinite(style.link.seconds))delete style.link.seconds
    }
    if(typeof style.name!=='string'||!Number.isInteger(style.minutes)||!Array.isArray(style.tracks))throw Error()
    style.spotify=desktop&&style.spotify===true
    if(style.spotify)style.set=false
    const t=style.tempo
    if(t){
      const mode=t.mode==='bpm'&&validBpm(t.target)?'bpm':'original'
      style.tempo={...newTempo(),mode,target:mode==='bpm'?t.target:70,
        bpms:t.bpms&&typeof t.bpms==='object'?t.bpms:{},factors:t.factors??{}}
    }
    if(desktop){
      style.tracks=style.tracks.filter(t=>typeof t.name==='string'&&typeof t.path==='string'&&/^(?:[a-z]:[\\/]|\\\\)/i.test(t.path)&&isAudio(t.name))
    }else{
      const cached=style.order?.map(k=>sessionFiles.get(k))??[]
      style.tracks=cached.every(t=>!!t)?cached as Track[]:[]
    }
  }
  return p
}

export function readPlan():Plan {
  try{
    if(preferences().recall)return deserializePlan(JSON.parse(localStorage.getItem(storageKey)??'null'))
  }catch{ /* missing or older settings */ }
  return blankPlan()
}

export function snapshot(p:Plan){
  const copy=structuredClone(p)
  for(const s of copy.styles){
    if(!desktop){
      if(s.tracks.length)s.order=s.tracks.map(t=>t.identity??t.name)
      s.tracks=[]
    }
    if(s.tempo){
      const ids=desktop&&s.tracks.length?s.tracks.map(t=>t.path):s.order??[]
      const original=s.tempo.bpms
      const factors=s.tempo.factors??{}
      s.tempo.factors=Object.fromEntries(ids.filter(id=>[1,2,.5].includes(factors[id])).map(id=>[id,factors[id]]))
      s.tempo.bpms=Object.fromEntries(ids.filter(id=>validBpm(original[id])).map(id=>[id,original[id]]))
    }
  }
  return copy
}
export function savePlan(p:Plan){
  try{
    localStorage.setItem(storageKey,JSON.stringify(snapshot(p)))
    return true
  }catch{return false}
}

export type Profile={name:string;plan:Plan}
const profileKey='autodj-shift.profiles.v1'
const sessionFiles=new Map<string,Track>()
export function profiles():Profile[]{
  const saved=JSON.parse(localStorage.getItem(profileKey)??'[]')
  if(!Array.isArray(saved)||saved.some(p=>!p||typeof p.name!=='string'||!p.plan))throw Error()
  return saved
}

export function storeProfiles(items:Profile[]){
  localStorage.setItem(profileKey,JSON.stringify(items))
  const used=new Set(items.flatMap(item=>item.plan.styles.flatMap(style=>style.order??[])))
  for(const id of sessionFiles.keys())if(!used.has(id))sessionFiles.delete(id)
}
export function saveProfile(name:string,plan:Plan){
  const items=profiles().filter(p=>p.name.toLowerCase()!==name.toLowerCase())
  storeProfiles([{name,plan:snapshot(plan)},...items])
  if(!desktop)for(const style of plan.styles)for(const t of style.tracks){
    if(t.identity)sessionFiles.set(t.identity,t)
  }
}
export async function nativeFiles(defaultPath?:string){
  const paths=await open({defaultPath,multiple:true,title:'Wybierz muzykę',filters:[{name:'Pliki audio',extensions}]})
  return (paths??[]).map(path=>({path,name:path.split(/[\\/]/).pop()||path}))
}
const objects=new Set<string>()
export function releaseUnused(plan:Plan){
  const keep=new Set(plan.styles.flatMap(s=>s.tracks.map(t=>t.path)))
  for(const file of sessionFiles.values())keep.add(file.path)
  for(const path of objects){
    if(!keep.has(path)){URL.revokeObjectURL(path);objects.delete(path)}
  }
}
export function webTrack(file:File,relative=file.webkitRelativePath||file.name):Track{
  const path=URL.createObjectURL(file)
  objects.add(path)
  return {name:file.name,relative,path,identity:relative+'|'+file.size+'|'+file.lastModified}
}
export function webFiles(files:FileList){
  return Array.from(files).filter(f=>isAudio(f.name)).map(f=>webTrack(f))
}
export function createMedia(path:string){
  return new Audio(desktop?convertFileSrc(path):path)
}
