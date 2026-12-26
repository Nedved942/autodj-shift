import type {Style,Track} from './schedule.ts'

export type Tempo={
  mode:'original'|'bpm'
  target:number
  bpms:Record<string,number>
  // A manual factor locks the interpretation even after changing the target.
  factors?:Record<string,number>
}
export const newTempo=():Tempo=>({mode:'original',target:70,bpms:{}})
export const keyFor=(track:Track)=>track.identity??track.path
export const validBpm=(b:number)=>Number.isFinite(b)&&b>=30&&b<=300
export const round=(n:number)=>Math.round(n*10)/10
export const clampRate=(n:number)=>Math.max(.8,Math.min(1.2,n))
export function matching(t:Tempo,track:Track){
  const key=keyFor(track),raw=t.bpms[key]
  if(!validBpm(raw)||!validBpm(t.target))return
  const factor=t.factors?.[key]
  const half=raw>=120 && raw<=200 && t.target<=90 && raw>=t.target*1.4
  const double=raw>=55 && raw<=90 && t.target>=110 && t.target>=raw*1.6
  const auto=half ? .5 : double ? 2 : 1
  const scale=factor===1||factor===.5||factor===2?factor:auto
  const source=raw*scale
  const requested=t.target/source
  const automatic=!factor&&auto!==1
  // Ambiguous half-time estimates can turn an intended slowdown into a
  // large acceleration. Let the DJ confirm ÷2 before making that jump.
  const review=automatic&&scale===.5&&requested>1.10
  const rate=review?1:clampRate(requested)
  return {raw,source,rate,result:round(source*rate),limited:!review&&requested!==rate,scale,automatic,review}
}
export function rateFor(style:Style,track?:Track){
  const tempo=style.tempo
  if(tempo?.mode!=='bpm'||!track||style.link||style.spotify)return 1
  return matching(tempo,track)?.rate??1
}
export function tempoLabel(style:Style,track?:Track){
  const t=style.tempo
  if(t?.mode!=='bpm'||style.link||style.spotify)return 'Tempo'
  if(!track)return t.target+' BPM'
  const m=matching(t,track)
  return m?.review?'Oryginał':m?m.result+' BPM'+(m.limited?' · limit':''):'Oryginał'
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
  const correlation=new Float32Array(810)
  for(let lag=58;lag<correlation.length;lag++){
    let v=0
    for(let i=lag;i<count;i++)v+=curve[i]*curve[i-lag]
    correlation[lag]=v/total
  }
  const score=(n:number)=>Math.max(correlation[n-1],correlation[n],correlation[n+1])
  let best=0,offset=0
  for(let lag=60;lag<=200;lag++){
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
