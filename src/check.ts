import {convertFileSrc} from '@tauri-apps/api/core'
import {desktop,spotify} from './files.ts'
import {recordIssue} from './history.ts'
import {keyFor,validBpm} from './tempo.ts'
import {prepareSound} from './analysis.ts'
import type {SoundCache} from './sound.ts'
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
export async function inspect(plan:Plan,signal:AbortSignal,status:(s:string)=>void,fallback:boolean,cache:SoundCache,normalize:boolean,reportTempo:(message:string)=>void){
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
    const needsBpm=(t:Track)=>tempo?.mode==='bpm'&&!validBpm(tempo.bpms[keyFor(t)])
    const pending=s.tracks.filter(t=>!bad.has(t.path)&&(needsBpm(t)||normalize))
    let unknown=0,unmeasured=0
    for(const [i,t] of pending.entries()){
      if(signal.aborted)return ''
      status('Analizuję dźwięk · '+s.name+' · '+(i+1)+' / '+pending.length)
      const bpm=await prepareSound(t,cache,signal,needsBpm(t))
      if(tempo&&needsBpm(t)){
        if(bpm)tempo.bpms[keyFor(t)]=bpm
        else unknown++
      }
      if(normalize&&!cache.get(t.path))unmeasured++
    }
    if(unknown)reportTempo('Brak pomiaru BPM · '+s.name+' · '+unknown+' '+(unknown===1?'plik':unknown%10>=2&&unknown%10<=4&&Math.floor(unknown/10)%10!==1?'pliki':'plików')+' w oryginalnym tempie.')
    if(unmeasured)notice='Bez wyrównania głośności · '+unmeasured+' nagrań w stylu '+s.name+'.'
  }
  if(unavailable&&(!fallback||unavailable===2))throw Error(notice)
  return notice
}
