import {save} from '@tauri-apps/plugin-dialog'
import {writeTextFile} from '@tauri-apps/plugin-fs'
import {desktop,deserializePlan,type Profile} from './files.ts'
import {validate,type Track,type Style} from './schedule.ts'
import {isAudio} from './queue.ts'
import {keyFor,validBpm,type Tempo} from './tempo.ts'

function mapped(tempo:Tempo|undefined,pairs:string[][]){
  if(!tempo)return
  const bpms:Record<string,number>={},factors:Record<string,number>={}
  for(const [prev,next] of pairs){
    if(validBpm(tempo.bpms[prev]))bpms[next]=tempo.bpms[prev]
    const f=tempo.factors?.[prev]
    if(f&&[1,2,.5].includes(f))factors[next]=f
  }
  return {mode:tempo.mode,target:tempo.target,bpms,factors}
}
// Exchange the file names, never a playable local path or permission.
export async function exportProfile(item:Profile){
  const plan=deserializePlan(item.plan)
  for(const s of plan.styles){
    const pairs=s.tracks.length?s.tracks.map(t=>[keyFor(t),'file:'+t.name]):
      (s.order??[]).map(id=>[id,id.startsWith('file:')?id:'file:'+id.replace(/\|\d+\|\d+$/,'').split('/').pop()])
    s.order=pairs.map(p=>p[1]);s.tracks=[]
    s.tempo=mapped(s.tempo,pairs)
  }
  const data=JSON.stringify({format:'autodj-shift/1',name:item.name,plan},null,2)
  const name='AutoDJ-'+item.name.replace(/[^\p{L}\p{N} _-]/gu,'_')+'.json'
  if(desktop){
    const path=await save({defaultPath:name,filters:[{name:'Profil AutoDJ Shift',extensions:['json']}]})
    if(path)await writeTextFile(path,data)
  }else{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
    a.download=name;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
}
export async function importProfile(file:File):Promise<Profile>{
  if(file.size>4*1024*1024)throw Error()
  const data=JSON.parse(await file.text())
  if(data.format!=='autodj-shift/1'||typeof data.name!=='string'||!data.name.trim()||data.name.length>54)throw Error()
  const p=data.plan
  for(const s of p.styles){
    if(!Array.isArray(s.tracks)||s.tracks.length||!Array.isArray(s.order)||s.order.some((k:string)=>
      typeof k!=='string'||!k.startsWith('file:')||/[\\/:]/.test(k.slice(5))||!isAudio(k)))throw Error()
    if(s.tempo&&(!s.tempo.bpms||typeof s.tempo.bpms!=='object'))throw Error()
    if(typeof s.set!=='boolean'||typeof s.name!=='string'||s.name.length>24||s.minutes<1||s.minutes>180)throw Error()
  }
  const plan=deserializePlan(p)
  if(validate(plan,false)||typeof plan.fade!=='boolean'||plan.times.some(t=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))throw Error()
  return {name:data.name.trim(),plan}
}

export function reconnect(style:Style,tracks:Track[]){
  if(style.tracks.length||!style.order?.length||!style.order.every(k=>k.startsWith('file:')))return
  const byName=new Map<string,Track[]>()
  for(const track of tracks){
    const key='file:'+track.name
    if(!byName.has(key))byName.set(key,[])
    byName.get(key)!.push(track)
  }
  const order:Track[]=[]
  for(const key of style.order){
    const candidates=byName.get(key)
    if(candidates?.length!==1)return
    order.push(candidates[0]);byName.delete(key)
  }
  const tempo=mapped(style.tempo,style.order.map((key,i)=>[key,keyFor(order[i])]))
  return {...style,tracks:order,tempo,order:undefined}
}
