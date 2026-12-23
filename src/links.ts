export type SavedSet={name:string;url:string;artist?:string;cover?:string;seconds?:number;favorite?:boolean}

export function validURL(raw:string) {
  try {
    const url=new URL(raw)
    return /^https?:$/.test(url.protocol) && !url.username && !url.password && !!url.hostname
  } catch {return false}
}

export function provider(raw:string) {
  if(!validURL(raw)) return ''
  const host=new URL(raw).hostname.toLowerCase()
  if(host==='soundcloud.com'||host.endsWith('.soundcloud.com')) return 'SoundCloud'
  if(host==='mixcloud.com'||host.endsWith('.mixcloud.com')) return 'Mixcloud'
  return ''
}

export function embed(raw:string){
  const service=provider(raw)
  if(!service)return ''
  const u=new URL(raw)
  const parts=u.pathname.split('/').filter(Boolean)
  if(service==='Mixcloud'){
    if(parts.length!==2)return ''
    return 'https://player-widget.mixcloud.com/?mini=1&feed='+encodeURIComponent('/'+parts.join('/')+'/')
  }
  if(!['soundcloud.com','www.soundcloud.com','m.soundcloud.com','api.soundcloud.com'].includes(u.hostname)||
     parts.length<2||parts[1]==='sets')return ''
  u.protocol='https:'
  if(u.hostname==='m.soundcloud.com')u.hostname='soundcloud.com'
  return 'https://w.soundcloud.com/player/?auto_play=false&single_active=false&url='+encodeURIComponent(u.href)
}

const key='autodj-shift.sets.v1'
export function savedSets():SavedSet[]{
  try{
    const list=JSON.parse(localStorage.getItem(key)??'[]')
    return list.filter((s:SavedSet)=>s && typeof s.name==='string' && typeof s.url==='string' && validURL(s.url))
  } catch {return []}
}
export function storeSets(list:SavedSet[]){
  try{localStorage.setItem(key,JSON.stringify(list));return true}
  catch{return false}
}
