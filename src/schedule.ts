export type Track = { name: string; path: string }
export type Style = { spotify?: boolean; name: string; minutes: number; set: boolean; tracks: Track[] }
export type Plan = {
  styles: [Style, Style]
  mode: 'blocks' | 'fixed' | 'hybrid'
  times: string[]
  fade: boolean
}
export type Block = { index: number; side: number; planned: number; from: number; end: number }
export const minute = 60_000
export const clock = (at: number) => Number.isFinite(at)
  ? new Date(at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', hour12: false }) : '—'

export function duration(seconds: number) {
  if (!Number.isFinite(seconds)) return '—'
  const value = Math.max(0, Math.ceil(seconds))
  return [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, '0')).join(':')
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
    if (requireFiles && !style.spotify && !style.tracks.length) return 'Wybierz muzykę dla stylu „'+style.name+'”.'
    if (plan.mode !== 'fixed' && (!Number.isInteger(style.minutes) || style.minutes < 1 || style.minutes > 180))
      return 'Długość bloku musi wynosić od 1 do 180 minut.'
  }
  if (plan.mode !== 'blocks') {
    const times = plan.mode === 'fixed' ? plan.times : plan.times.slice(0,1)
    if (times.some(t=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Uzupełnij godziny w formacie 24-godzinnym.'
    const offsets = times.map(t=>t < times[0] ? '1'+t : '0'+t)
    if (offsets.some((t,k)=>k>0 && t<=offsets[k-1])) return 'Podaj kolejne godziny w obrębie jednej doby.'
  }
  return ''
}

export function first(plan: Plan, now: number): Block {
  let start = plan.mode === 'blocks' ? now : localTime(plan.times[0],now)
  if (start + minute <= now) start = nextDay(start)
  return block(plan,0,start,Math.max(start,now))
}

function block(plan: Plan,index: number, planned: number, actual: number): Block {
  const side = index%2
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
