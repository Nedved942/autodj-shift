import type {Tempo} from './tempo.ts'
import {embed,type SavedSet} from './links.ts'
export type Track = { name: string; path: string; relative?:string; identity?:string }
export type Style = { tempo?:Tempo; order?:string[]; shuffle?:boolean; spotify?: boolean; link?:SavedSet; name: string; minutes: number; set: boolean; tracks: Track[] }
export type Plan = {
  styles: [Style, Style]
  mode: 'blocks' | 'fixed' | 'hybrid'
  times: string[]
  firstChange?:string
  startSide?:0|1
  fadeSeconds?:number
  fade: boolean
}
export type Block = { index: number; side: number; planned: number; from: number; end: number }
export const minute = 60_000
export const clock = (at: number) => Number.isFinite(at)
  ? new Date(at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', hour12: false }) : '—'

export function duration(seconds: number) {
  if (!Number.isFinite(seconds)) return '—'
  const value = Math.max(0, Math.ceil(seconds))
  const parts=value>=3600?[Math.floor(value/3600),Math.floor(value/60)%60,value%60]:[Math.floor(value/60),value%60]
  return parts.map(n => String(n).padStart(2, '0')).join(':')
}

function localTime(time: string, day: number) {
  const d = new Date(day)
  const [h,m] = time.split(':').map(Number)
  return d.setHours(h,m,0,0)
}

function nextDay(at: number) {
  const d = new Date(at)
  return d.setDate(d.getDate()+1)
}

export function validate(plan: Plan, requireFiles = true) {
  if(plan.styles.every(s=>s.spotify)) return 'Wybierz Spotify dla jednego stylu. Drugiemu przypisz lokalne pliki.'
  for (const [i, style] of plan.styles.entries()) {
    if (!style.name.trim()) return 'Nadaj nazwę stylowi '+(i+1)+'.'
    if(requireFiles && style.link && (!embed(style.link.url)||!style.set||style.spotify))
      return 'Wybierz bezpośredni link do pojedynczego seta z SoundCloud lub Mixcloud.'
    if (requireFiles && !style.spotify && !style.link && !style.tracks.length) return 'Wybierz muzykę dla stylu „'+style.name+'”.'
    if (plan.mode !== 'fixed' && (!Number.isInteger(style.minutes) || style.minutes < 1 || style.minutes > 180))
      return 'Długość bloku musi wynosić od 1 do 180 minut.'
  }
  if (plan.mode !== 'blocks') {
    const times = plan.mode === 'fixed' ? plan.times : [plan.firstChange??plan.times[0]]
    if (times.some(t=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Uzupełnij godziny w formacie 24-godzinnym.'
    const offsets = times.map(t=>t < times[0] ? '1'+t : '0'+t)
    if (offsets.some((t,k)=>k>0 && t<=offsets[k-1])) return 'Podaj kolejne godziny w obrębie jednej doby.'
  }
  return ''
}

export function first(plan: Plan, now: number): Block {
  if(plan.mode==='hybrid' && plan.firstChange!==undefined) {
    return {...block(plan,0,now,now),end:nextClock(plan.firstChange,now)}
  }
  let start = plan.mode === 'blocks' ? now : localTime(plan.times[0],now)
  if (start + minute <= now) start = nextDay(start)
  return block(plan,0,start,Math.max(start,now))
}

export const sideAt=(plan:Plan,index:number)=>(index+(plan.startSide===1?1:0))%2

function block(plan: Plan,index: number, planned: number, actual: number): Block {
  const side = sideAt(plan,index)
  let end = (plan.mode === 'blocks' ? actual : planned) + plan.styles[side].minutes * minute
  if (plan.mode === 'fixed') {
    end = index+1 < plan.times.length ? localTime(plan.times[index+1],planned) : Infinity
    if (end <= planned) end = nextDay(end)
  }
  return {index,side,planned,from:actual,end}
}

// Skip expired clock slots after a long song, without playing a burst of missed sources.
export function following(plan: Plan,current: Block, now: number): Block {
  if (!Number.isFinite(current.end)) return current
  let next = block(plan,current.index+1,current.end,now)
  if (plan.mode === 'hybrid' && next.end <= now) {
    const cycle = (plan.styles[0].minutes+plan.styles[1].minutes)*minute
    const skip = Math.floor((now-current.end)/cycle)
    next = block(plan,next.index+skip*2,current.end+skip*cycle,now)
  }
  while (next.end <= now) next = block(plan,next.index+1,next.end,now)
  return next
}

export function preview(plan: Plan, current: Block, count=6) {
  const result = [current]
  let b=current
  while (result.length<count && Number.isFinite(b.end)) {
    b=following(plan,b,b.end)
    result.push(b)
  }
  return result
}

// A time in the current minute means "as soon as this song finishes".
export function nextClock(hhmm:string, now:number) {
  const end=localTime(hhmm,now)
  return end+minute<=now ? nextDay(end) : Math.max(now,end)
}

// Only the upcoming boundary can be moved. Keep later manual times on
// their original dates, even if the change crosses midnight.
export function revisedEnd(plan:Plan,b:Block,now:number,manual?:string) {
  if(manual!==undefined){
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(manual))return NaN
    const end=nextClock(manual,now)
    if(rolledOver(end,now))return NaN
    if(plan.mode==='fixed' && end>=following(plan,b,b.end).end)return NaN
    return end
  }
  return plan.mode==='fixed'?b.end:(plan.mode==='blocks'?b.from:b.planned)+plan.styles[b.side].minutes*minute
}

// A past wall-clock time usually means stale input, except around midnight.
// Today's later starts (including tonight) remain valid.
function rolledOver(at:number,now:number){
  return at-now>12*60*minute&&new Date(at).toDateString()!==new Date(now).toDateString()
}
export function staleTime(plan:Plan,now:number){
  if(plan.mode==='blocks')return false
  const b=first(plan,now)
  return rolledOver(plan.mode==='hybrid'&&plan.firstChange!==undefined?b.end:b.from,now)
}
export const suggestedTime=(now:number,minutes=5)=>Math.ceil(now/minute)*minute+Math.max(5,minutes)*minute
export function freshTimes(plan:Plan,now:number){
  if(plan.mode==='blocks')return plan
  const immediate=plan.mode==='hybrid'&&plan.firstChange!==undefined
  const b=first(plan,now)
  if(immediate){
    if(b.end>now&&!staleTime(plan,now))return plan
    return {...plan,firstChange:clock(suggestedTime(now,plan.styles[b.side].minutes))}
  }
  if(b.from>now&&!staleTime(plan,now))return plan
  const start=localTime(plan.times[0],now)
  const delta=suggestedTime(now)-start
  if(!Number.isFinite(delta))return plan
  return {...plan,times:plan.times.map(t=>clock(localTime(t,now)+delta))}
}
