import {estimateBpm} from './tempo.ts'

export type SoundInfo={bpm?:number;peaks:number[];gain:number;duration:number}
export type SoundCache=Map<string,SoundInfo|null>

// A channel-independent peak envelope and gated 400 ms RMS estimate.
// The level trim is fixed for the track and can only reduce the output.
export function summarize(channels:Float32Array[],rate:number):SoundInfo{
  const length=channels[0].length
  const peaks=Array<number>(160).fill(0)
  const size=Math.round(rate*.4)
  const powers:number[]=[]
  let highest=0
  for(let start=0;start<length;start+=size){
    const end=Math.min(length,start+size)
    let energy=0
    for(const channel of channels){
      for(let j=start;j<end;j++){
        const value=channel[j]
        const bin=Math.floor(j*peaks.length/length)
        peaks[bin]=Math.max(peaks[bin],Math.abs(value))
        energy+=value*value
      }
    }
    const power=energy/((end-start)*channels.length)
    if(power>1e-6){
      powers.push(power)
      highest=Math.max(highest,power)
    }
  }
  const active=powers.filter(v=>v>=highest*.01)
  const rms=active.length?Math.sqrt(active.reduce((sum,n)=>sum+n,0)/active.length):0
  const gain=rms?Math.min(1,Math.max(10**(-12/20),10**(-18/20)/rms)):1
  return {peaks,gain,duration:length/rate}
}

// Prefer the most energetic channel per window. Summing stereo can cancel
// opposing channels. Keep a single measured tempo, never average two genres.
export function detectTempo(channels:Float32Array[],rate:number){
  const length=channels[0].length
  if(length<8*rate)return 0
  const span=Math.min(length,rate*24)
  const offsets=length<36*rate?[0]:[.1,.5,.9].map(f=>Math.floor((length-span)*f))
  const votes:number[]=[]
  for(const start of offsets){
    let energy=-1,selected=channels[0]
    for(const channel of channels){
      let sum=0
      for(let j=start;j<start+span;j+=4)sum+=channel[j]**2
      if(sum>energy){energy=sum;selected=channel}
    }
    const bpm=estimateBpm(selected.subarray(start,start+span),rate)
    if(bpm)votes.push(bpm)
  }
  if(votes.length<2)return votes[0]??0
  const near=(a:number,b:number)=>Math.abs(a-b)<=1
  const compatible=(a:number,b:number)=>near(a,b)||near(a/2,b)||near(a,b/2)
  const score=(n:number)=>votes.reduce((v,k)=>v+(near(k,n)?2:compatible(k,n)?1:0),0)
  const best=votes.sort((a,b)=>score(b)-score(a))[0]
  if(score(best)<=2)return 0
  return best
}

// Fade to the true end, including when a BPM correction changes the rate.
export function songEnvelope(time:number,duration:number,rate:number,seconds:number){
  if(!(seconds>0&&duration>0&&Number.isFinite(time)))return 1
  const width=Math.min(seconds*rate,duration/4)
  const x=Math.max(0,Math.min(1,time/width,(duration-time)/width))
  return x*x*(3-2*x)
}
