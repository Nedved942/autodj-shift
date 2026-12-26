import type {Track,Style} from './schedule.ts'

export const extensions=['mp3','wav','ogg','m4a','aac','flac','opus','webm']
export const isAudio=(name:string)=>extensions.includes(name.split('.').pop()?.toLowerCase()??'') && name.includes('.')
const compare=new Intl.Collator('pl',{numeric:true,sensitivity:'base'}).compare

export function sorted(tracks:Track[],byPath=false){
  return tracks.slice().sort((a,b)=>compare(byPath?(a.relative??a.path):a.name,byPath?(b.relative??b.path):b.name))
}

export function move(tracks:Track[],from:number,to:number){
  if(from===to||from<0||to<0||from>=tracks.length||to>=tracks.length)return tracks
  const next=tracks.slice()
  next.splice(to,0,...next.splice(from,1))
  return next
}

export function mergeTracks(old:Track[],incoming:Track[]){
  const seen=new Set(old.map(t=>t.identity??t.path))
  const result=old.slice()
  for(const entry of incoming){
    const key=entry.identity??entry.path
    if(!seen.has(key)){seen.add(key);result.push(entry)}
  }
  return result
}

// The playback order is separate from the user's list. Each deck owns its
// own cursor, including while its style is away or the set is paused.
export class Rotation {
  private size:number
  private shuffle:boolean
  private order:number[]=[]
  private cursor=0
  private past:number[][]=[]
  private future:number[][]=[]

  constructor(style:Style,keep?:number){
    this.size=style.tracks.length
    this.shuffle=!!style.shuffle && !style.link && !style.spotify
    this.refill()
    if(keep!==undefined && keep>=0 && keep<this.size){
      const offset=this.order.indexOf(keep)
      if(this.shuffle)[this.order[0],this.order[offset]]=[keep,this.order[0]]
      else this.cursor=offset
    }
  }

  private refill(previous?:number){
    this.cursor=0
    this.order=Array.from({length:this.size},(_,i)=>i)
    if(!this.shuffle)return
    for(let i=this.size-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[this.order[i],this.order[j]]=[this.order[j],this.order[i]]
    }
    if(this.size>1&&this.order[0]===previous){
      const j=1+Math.floor(Math.random()*(this.size-1))
      ;[this.order[0],this.order[j]]=[this.order[j],this.order[0]]
    }
  }
  snapshot(){return {cursor:this.cursor,order:[...this.order]}}
  restore(state:{cursor:number;order:number[]}){
    if(!state||!Array.isArray(state.order)||state.order.length!==this.size||
      !Number.isInteger(state.cursor)||state.cursor<0||state.cursor>=this.size||
      new Set(state.order).size!==this.size||state.order.some(i=>!Number.isInteger(i)||i<0||i>=this.size))return
    this.past=[]
    this.future=[]
    this.order=state.order.slice()
    this.cursor=state.cursor
  }
  get index(){return this.order[this.cursor]??0}
  get position(){return this.cursor+1}
  // Retain recent shuffle rounds so back/forward retraces the same songs.
  previous(){
    if(!this.size)return
    if(this.cursor>0){this.cursor--;return}
    if(this.shuffle&&this.future.length<8){
      this.future.push(this.order)
      this.order=this.past.pop()??this.order.slice()
    }
    this.cursor=this.size-1
  }
  advance(){
    const prev=this.index
    if(++this.cursor<this.size)return
    if(this.shuffle){
      this.past.push(this.order)
      if(this.past.length>8)this.past.shift()
      const next=this.future.pop()
      if(next){this.cursor=0;this.order=next;return}
    }
    this.refill(prev)
  }
}
