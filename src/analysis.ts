import {desktop} from './files.ts'
import {convertFileSrc} from '@tauri-apps/api/core'
import type {Track} from './schedule.ts'
import {estimateBpm} from './tempo.ts'

async function lengthOf(src:string,signal:AbortSignal){
  const audio=new Audio()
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

export async function measure(track:Track,signal:AbortSignal){
  const src=desktop?convertFileSrc(track.path):track.path
  if(!desktop&&!src.startsWith('blob:'))return 0
  const duration=await lengthOf(src,signal)
  // decodeAudioData decodes a whole file. Long mixes need manual tempo.
  if(!(duration>=8&&duration<=720))return 0
  const response=await fetch(src,{signal})
  if(!response.ok||Number(response.headers.get('content-length'))>100*1024*1024)return 0
  const bytes=await response.arrayBuffer()
  if(signal.aborted||bytes.byteLength>100*1024*1024)return 0
  const ctx=new OfflineAudioContext(1,1,12000)
  const buffer=await ctx.decodeAudioData(bytes)
  if(signal.aborted)return 0
  const channel=buffer.getChannelData(0)
  const from=Math.floor(Math.max(0,Math.min(25,(duration-60)/2))*buffer.sampleRate)
  return estimateBpm(channel.subarray(from,from+60*buffer.sampleRate),buffer.sampleRate)
}
