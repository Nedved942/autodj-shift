import {desktop} from './files.ts'
import {convertFileSrc} from '@tauri-apps/api/core'
import type {Track} from './schedule.ts'
import {detectTempo,summarize,type SoundCache} from './sound.ts'

async function lengthOf(src:string,signal:AbortSignal){
  const audio=document.createElement('audio')
  audio.preload='metadata'
  try{
    return await new Promise<number>((resolve,reject)=>{
      audio.onloadedmetadata=()=>resolve(audio.duration)
      audio.onerror=reject
      signal.addEventListener('abort',()=>reject(Error('cancelled')),{once:true})
      audio.src=src
    })
  }finally{audio.onerror=null;audio.removeAttribute('src');audio.load()}
}

async function decode(track:Track,signal:AbortSignal){
  if(signal.aborted)return
  const src=desktop?convertFileSrc(track.path):track.path
  if(!desktop&&!src.startsWith('blob:'))return
  const duration=await lengthOf(src,signal)
  // decodeAudioData decodes a whole file. Long mixes need manual tempo.
  if(!(duration>0&&duration<=720)||signal.aborted)return
  const response=await fetch(src,{signal})
  if(!response.ok||Number(response.headers.get('content-length'))>100*1024*1024)return
  const bytes=await response.arrayBuffer()
  if(signal.aborted||bytes.byteLength>100*1024*1024)return
  const ctx=new OfflineAudioContext(1,1,12000)
  const buffer=await ctx.decodeAudioData(bytes)
  if(signal.aborted)return
  const channels=Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,i)=>buffer.getChannelData(i))
  return {channels,rate:buffer.sampleRate}
}

export async function measure(track:Track,signal:AbortSignal,cache?:SoundCache,bpm=true){
  const audio=await decode(track,signal)
  if(!audio)return 0
  const result=bpm?detectTempo(audio.channels,audio.rate):undefined
  if(cache)cache.set(track.path,{...summarize(audio.channels,audio.rate),bpm:result})
  return result??0
}

export async function prepareSound(track:Track,cache:SoundCache,signal:AbortSignal,bpm=false){
  if(signal.aborted||(!bpm&&cache.has(track.path)))return 0
  const child=new AbortController(),abort=()=>child.abort()
  signal.addEventListener('abort',abort)
  const timer=setTimeout(abort,20000)
  try{
    return await measure(track,child.signal,cache,bpm).catch(()=>0)
  }finally{
    clearTimeout(timer)
    signal.removeEventListener('abort',abort)
    if(!signal.aborted&&!cache.has(track.path))cache.set(track.path,null)
  }
}
