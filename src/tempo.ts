import type {Style,Track} from './schedule.ts'

export type Tempo={
  mode:'percent'|'bpm'
  percent:number
  target:number
  bpms:Record<string,number>
}
export const newTempo=():Tempo=>({mode:'percent',percent:100,target:120,bpms:{}})
export const keyFor=(track:Track)=>track.identity??track.path
export const validBpm=(b:number)=>Number.isFinite(b)&&b>=30&&b<=300
export const allowed=(rate:number)=>Number.isFinite(rate)&&rate>=.8&&rate<=1.2

export function rateFor(style:Style,track?:Track){
  const tempo=style.tempo
  if(!tempo||style.link||style.spotify)return 1
  if(tempo.mode==='percent')return allowed(tempo.percent/100)?tempo.percent/100:1
  const bpm=track&&tempo.bpms[keyFor(track)]
  if(!bpm||!validBpm(bpm)||!validBpm(tempo.target))return 1
  const rate=tempo.target/bpm
  return allowed(rate)?rate:1
}

export function tempoLabel(style:Style,track?:Track){
  const tempo=style.tempo
  if(!tempo||style.link||style.spotify)return 'Tempo'
  if(tempo.mode==='bpm'){
    if(track){
      const bpm=tempo.bpms[keyFor(track)]
      if(!validBpm(bpm)||!validBpm(tempo.target)||!allowed(tempo.target/bpm))return 'Oryginał'
    }
    return tempo.target+' BPM'
  }
  return tempo.percent===100?'Tempo':(tempo.percent>100?'+':'')+(tempo.percent-100)+'%'
}

// Measure periodic changes in bass and broadband energy at 200 samples/s.
// A low correlation is treated as unknown, never as a playback instruction.
export function estimateBpm(data:Float32Array,sampleRate:number){
  const hop=Math.round(sampleRate/200)
  const count=Math.floor(data.length/hop)
  if(count<1600)return 0
  const curve=new Float32Array(count)
  let prev=0,prevLow=0,low=0,total=0
  const filter=1-Math.exp(-2*Math.PI*160/sampleRate)
  for(let i=0;i<count;i++){
    let all=0,bass=0
    for(let k=i*hop;k<(i+1)*hop;k++){
      const x=data[k]
      low+=filter*(x-low)
      all+=x*x
      bass+=low*low
    }
    all=Math.sqrt(all);bass=Math.sqrt(bass)
    const onset=Math.max(0,all-prev)+1.8*Math.max(0,bass-prevLow)
    prev=all;prevLow=bass
    curve[i]=onset;total+=onset*onset
  }
  if(total<.001)return 0
  const correlation=new Float32Array(750)
  for(let lag=58;lag<correlation.length;lag++){
    let v=0
    for(let i=lag;i<count;i++)v+=curve[i]*curve[i-lag]
    correlation[lag]=v/total
  }
  const score=(n:number)=>Math.max(correlation[n-1],correlation[n],correlation[n+1])
  let best=0,offset=0
  for(let lag=60;lag<=185;lag++){
    // Include four-beat repetition so syncopated accents do not win over the bar.
    const value=correlation[lag]+.55*score(lag*2)+.32*score(lag*3)+.48*score(lag*4)
    const weight=value*(1-.12*Math.abs(Math.log2(lag/100)))
    if(weight>best){best=weight;offset=lag}
  }
  if(best<.19||correlation[offset]<.09)return 0
  let sum=0,weight=0
  for(let factor=1;factor<=4;factor++){
    const j=offset*factor
    for(let lag=j-2;lag<=j+2;lag++){
      const w=correlation[lag]**2
      sum+=lag/factor*w
      weight+=w
    }
  }
  return Math.round(60*sampleRate/hop*weight/sum)
}
