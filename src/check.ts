import {convertFileSrc} from '@tauri-apps/api/core'
import {desktop,spotify} from './files.ts'
import {recordIssue} from './history.ts'
import {keyFor,validBpm} from './tempo.ts'
import {measure} from './analysis.ts'
import type {Plan,Track} from './schedule.ts'

function probe(track:Track,signal:AbortSignal){
  return new Promise<boolean>(resolve=>{
    const audio=document.createElement('audio')
    const timer=setTimeout(()=>done(false),6500)
    const stop=()=>done(false)
    function done(ok:boolean){
      clearTimeout(timer)
      signal.removeEventListener('abort',stop)
      audio.onloadedmetadata=audio.onerror=null
      audio.removeAttribute('src');audio.load()
      resolve(ok)
    }
    signal.addEventListener('abort',stop,{once:true})
    audio.preload='metadata'
    audio.onloadedmetadata=()=>done(Number.isFinite(audio.duration)&&audio.duration>0)
    audio.onerror=()=>done(false)
    audio.src=desktop?convertFileSrc(track.path):track.path
  })
}
export async function inspect(plan:Plan,signal:AbortSignal,status:(s:string)=>void,fallback:boolean){
  let notice='',unavailable=0
  if(plan.styles.some(s=>s.spotify)){
    const [state,title]=await spotify('read')
    if(state!=='paused'||!title)throw Error('Uruchom utwór w Spotify Desktop na tym komputerze i wstrzymaj go przed startem.')
  }
  for(const s of plan.styles){
    if(signal.aborted)return ''
    if(s.spotify)continue
    if(s.link){
      if(!navigator.onLine){unavailable++;notice='Brak połączenia z internetem. Sprawdź dostęp do seta.';recordIssue(notice)}
      continue
    }
    const bad=new Set<string>()
    let index=0,checked=0
    const scan=async()=>{
      while(!signal.aborted&&index<s.tracks.length){
        const t=s.tracks[index++]
        const ok=await probe(t,signal)
        if(signal.aborted)return
        if(!ok){bad.add(t.path);recordIssue('Nie odczytano nagrania · '+t.name)}
        status('Sprawdzam · '+s.name+' · '+(++checked)+' / '+s.tracks.length)
      }
    }
    await Promise.all(Array.from({length:4},scan))
    if(bad.size===s.tracks.length){
      unavailable++
      notice='Brak dostępnych plików · '+s.name+'. Sprawdź folder i podłączone dyski.'
    }else if(bad.size)notice='Problemy z odczytem · '+s.name+' · '+bad.size+'. Sprawdź historię błędów.'
    const tempo=s.tempo
    if(tempo?.mode==='bpm'){
      const missing=s.tracks.filter(t=>!bad.has(t.path)&&!validBpm(tempo.bpms[keyFor(t)]))
      let unknown=0
      for(const [i,t] of missing.entries()){
        if(signal.aborted)return ''
        status('Sprawdzam BPM · '+s.name+' · '+(i+1)+' / '+missing.length)
        const child=new AbortController(),abort=()=>child.abort()
        signal.addEventListener('abort',abort)
        const timer=setTimeout(abort,20000)
        const bpm=await measure(t,child.signal).catch(()=>0)
        clearTimeout(timer);signal.removeEventListener('abort',abort)
        if(bpm)tempo.bpms[keyFor(t)]=bpm
        else unknown++
      }
      if(unknown)notice='Brak pomiaru BPM · '+unknown+' nagrań zagra w oryginalnym tempie.'
    }
  }
  if(unavailable&&(!fallback||unavailable===2))throw Error(notice)
  return notice
}
