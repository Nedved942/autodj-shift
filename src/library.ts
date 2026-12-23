import {embed,provider,type SavedSet} from './links.ts'

export function artwork(value:unknown){
  if(typeof value!=='string')return
  try{
    const u=new URL(value)
    if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
      (u.hostname.endsWith('.sndcdn.com')||u.hostname==='thumbnailer.mixcloud.com'))return u.href
  }catch{}
}
export function lookupURL(raw:string){
  if(!embed(raw))return ''
  const u=new URL(raw)
  if(provider(raw)==='Mixcloud')return 'https://api.mixcloud.com/'+u.pathname.split('/').filter(Boolean).join('/')+'/'
  return 'https://soundcloud.com/oembed?format=json&url='+encodeURIComponent(raw)
}
const clean=(value:unknown)=>typeof value==='string'?value.trim().slice(0,160):''
export async function lookup(raw:string,signal:AbortSignal){
  const endpoint=lookupURL(raw)
  if(!endpoint)throw Error()
  const response=await fetch(endpoint,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!response.ok)throw Error()
  const data=await response.json()
  const mix=provider(raw)==='Mixcloud'
  const name=clean(mix?data.name:data.title)
  const artist=clean(mix?data.user?.name:data.author_name)
  if(!name)throw Error()
  return {name,artist,cover:artwork(mix?data.pictures?.medium:data.thumbnail_url),
    seconds:mix&&Number.isFinite(data.audio_length)&&data.audio_length>0?data.audio_length:undefined}
}
export const labelOf=(s:SavedSet)=>s.artist&&!s.name.toLowerCase().includes(s.artist.toLowerCase())?s.artist+' · '+s.name:s.name
export function filtered(list:SavedSet[],query:string,stars:boolean){
  const terms=query.trim().toLowerCase().split(/\s+/)
  return list.filter(s=>{
    if(stars&&!s.favorite)return false
    const text=[s.name,s.artist,provider(s.url),s.url].join(' ').toLowerCase()
    return terms.every(q=>text.includes(q))
  }).sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite))
}

// Position is local and separate for each style, even for the same URL.
const key='autodj-shift.cues.v1'
type Cue={url:string;side:number;seconds:number}
function cues():Cue[]{
  try{
    const rows=JSON.parse(localStorage.getItem(key)??'[]')
    return rows.filter((x:Cue)=>x&&typeof x.url==='string'&&Number.isFinite(x.seconds)&&x.seconds>0)
  }catch{return []}
}
export const positionOf=(url:string,side:number)=>cues().find(c=>c.url===url&&c.side===side)?.seconds??0
export function remember(url:string,side:number,position:number){
  const next=cues().filter(c=>c.url!==url||c.side!==side)
  if(Number.isFinite(position)&&position>=1)next.unshift({url,side,seconds:Math.floor(position)})
  try{localStorage.setItem(key,JSON.stringify(next.slice(0,200)));return true}catch{return false}
}
export function playTime(value:number){
  const sec=Math.floor(Math.max(0,value))
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].slice(sec<3600?1:0).map(n=>String(n).padStart(2,'0')).join(':')
}
