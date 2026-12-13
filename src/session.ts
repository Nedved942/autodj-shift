import {invoke} from '@tauri-apps/api/core'
import type {Player,ResumeState} from './player.ts'
import {desktop,deserializePlan,snapshot} from './files.ts'
import {validate,sideAt,type Plan} from './schedule.ts'
import {recordIssue} from './history.ts'
import {keyFor} from './tempo.ts'

const key='autodj-shift.session.v1'
export type Session={plan:Plan;queued?:Plan;state:ResumeState;time:number}
export function interrupted():Session|null{
  try{
    const v=JSON.parse(localStorage.getItem(key)??'null')
    if(!v)return null
    const plan=deserializePlan(v.plan),state=v.state,b=state.block
    if(b.end===null)b.end=Infinity
    if(validate(plan,false)||!Number.isFinite(state.at)||!Number.isFinite(v.time)||
       !Number.isInteger(b.index)||b.index<0||sideAt(plan,b.index)!==b.side||
       !Number.isFinite(b.from)||!Number.isFinite(b.planned)||typeof b.end!=='number'||
       !Array.isArray(state.decks)||state.decks.length!==2||state.decks.some((d:unknown)=>!d))return null
    return {plan,state,time:v.time,queued:desktop&&v.queued?deserializePlan(v.queued):undefined}
  }catch{return null}
}
export function sameQueue(a:Plan,b:Plan){
  return a.mode===b.mode&&a.startSide===b.startSide&&a.styles.every((s,i)=>{
    const t=b.styles[i]
    if(s.link||s.spotify)return s.link?.url===t.link?.url&&!!s.spotify===!!t.spotify
    const ids=s.tracks.length?s.tracks.map(keyFor):s.order??[]
    return !t.link&&!t.spotify&&ids.length===t.tracks.length&&ids.every((key,k)=>keyFor(t.tracks[k])===key)
  })
}
export function clearSession(){
  try{localStorage.removeItem(key)}catch{}
}
export function protect(p:Player){
  let last='',reported=false,awakeError=false
  const checkpoint=()=>{
    if(p.state==='stopped')return
    try{
      const data=JSON.stringify({plan:snapshot(p.plan),queued:p.queued?snapshot(p.queued):undefined,state:p.checkpoint(),time:Date.now()})
      localStorage.setItem(key,data)
    }catch{
      if(!reported){reported=true;p.notice='Nie można zapisać sesji na tym urządzeniu.';recordIssue(p.notice)}
    }
  }
  const pulse=()=>{
    if(!desktop||p.state==='stopped'||awakeError)return
    void invoke<boolean>('keep_awake').then(ok=>{if(!ok)throw Error()}).catch(()=>{
      awakeError=true;recordIssue('Nie udało się wstrzymać usypiania systemu.')
    })
  }
  const watch=()=>{
    const stamp=[p.block.index,p.deck.index,p.state,Math.floor(Date.now()/3000)].join('/')
    if(last!==stamp){last=stamp;checkpoint()}
  }
  watch();pulse()
  const check=setInterval(watch,500),wake=setInterval(pulse,15000)
  window.addEventListener('pagehide',checkpoint)
  return ()=>{clearInterval(check);clearInterval(wake);window.removeEventListener('pagehide',checkpoint)}
}
