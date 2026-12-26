import test from 'node:test'
import assert from 'node:assert/strict'
import {first,following,preview,validate,minute} from '../src/schedule.ts'
import {Player} from '../src/player.ts'
const start=new Date(2026,1,1,22,0).getTime()
const plan=(mode='hybrid',a=20,b=20)=>({
  styles:[a,b].map((minutes,i)=>({name:'Style '+i,minutes,set:!!i,tracks:['X','Y'].map(file=>({path:i+file,name:file}))})),
  mode,times:['22:00','22:20','22:40','00:01'],fade:false
})
function scenario(cfg=plan()){
  let time=start
  const created=[]
  const create=path=>{
    const a={path,currentTime:0,volume:1,play(){this.playing=true;return Promise.resolve()},pause(){this.playing=false},load(){},removeAttribute(){}}
    created.push(a)
    return a
  }
  const p=new Player(cfg,create,()=>{},()=>time)
  p.tick()
  return {p,created,at(m){time=start+m*minute;p.tick()}}
}
test('22:20 song ends 22:22, set resumes with its saved position',()=>{
  const {p,created,at}=scenario()
  const finish=p.deck.media.onended
  at(20); assert(p.waiting); assert.equal(created.length,1)
  at(22);finish();finish()
  assert.equal(p.block.side,1); assert.equal(p.block.end,start+40*minute)
  const set=p.deck.media;set.currentTime=1080
  at(40);assert(!set.playing);assert.equal(p.deck.media.path,'0Y')
  at(60);p.deck.media.onended()
  assert.equal(p.deck.media,set);assert.equal(set.currentTime,1080)
  p.stop();assert(created.every(a=>!a.playing))
})
for(const [a,b] of [[10,20],[15,15]])test('full relative blocks '+a+'/'+b,()=>{
  const {p,at}=scenario(plan('blocks',a,b))
  let t=0
  for(let k=0;k<4;k++){
    t+=a+1;at(t);p.deck.media.onended()
    assert.equal(p.block.end,start+(t+b)*minute)
    t+=b;at(t);assert.equal(p.block.side,0)
  }
})
test('queued durations, pause and simultaneous end are atomic',()=>{
  const {p,at}=scenario(plan('blocks'))
  at(5);p.pause();at(8);p.resume()
  p.queued=plan('blocks',20,10)
  at(23);p.deck.media.onended()
  assert.equal(p.block.end,start+33*minute);assert.equal(p.block.side,1)
})
test('scheduled start and midnight, last manual slot is open-ended',()=>{
  const cfg=plan('fixed');cfg.times=['23:30','23:45','00:10']
  const {p,at}=scenario(cfg)
  assert.equal(p.state,'scheduled');at(90);assert.equal(p.state,'playing')
  const rows=preview(cfg,p.block)
  assert.equal(rows.length,3);assert.equal(rows[2].from,start+130*minute);assert.equal(rows[2].end,Infinity)
  assert.equal(validate({...cfg,times:['22:00','21:00','20:00']}).length>0,true)
})
test('long overrun skips elapsed slots',()=>{
  const cfg=plan()
  assert.equal(following(cfg,first(cfg,start),start+65*minute).index,3)
})
test('playback failure can be retried or skipped, stale events are ignored',()=>{
  const {p,at}=scenario()
  const a=p.deck.media,stale=a.onended
  a.onerror();stale();assert.equal(p.state,'error')
  at(4);p.next();assert.equal(p.deck.media.path,'0Y')
  p.pause();stale();assert.equal(p.state,'paused')
})

test('Spotify parks after a title change, then resumes after the local set',async()=>{
  let t=start,title='Bachata A'
  const cfg=plan('blocks',10,20)
  cfg.styles[0].spotify=true
  cfg.styles[0].tracks=[]
  const calls=[]
  let started=false
  const p=new Player(cfg,()=>({
    play(){started=true;return Promise.resolve()},pause(){},removeAttribute(){},load(){}
  }),()=>{},()=>t,async action=>{
    calls.push(action)
    return ['playing',title,30,200]
  })
  const settle=()=>new Promise(resolve=>setImmediate(resolve))
  p.tick();await settle()
  t+=minute;title='Bachata B';p.tick();await settle()
  assert.equal(p.spotify.title,title)
  t+=9*minute;p.tick();await settle()
  assert(p.waiting);assert(!started)
  t+=minute;title='Bachata C';p.tick();await settle()
  assert(started);assert.equal(calls.at(-1),'park')
  t+=20*minute;p.tick();await settle()
  assert.equal(calls.at(-1),'play')
  await p.stop();assert.equal(calls.at(-1),'pause')
})

test('failed Spotify pause never starts local audio',async()=>{
  const cfg=plan()
  cfg.styles[0].spotify=true
  let t=start,local=false
  const p=new Player(cfg,()=>{local=true;throw Error()},()=>{},()=>t,async action=>{
    if(action==='park')throw Error('Pause failed')
    return ['playing',t===start?'A':'B',10,100]
  })
  p.tick();await new Promise(r=>setImmediate(r))
  t+=22*minute;p.tick();await new Promise(r=>setImmediate(r))
  assert.equal(p.state,'error')
  assert.equal(local,false)
  cfg.styles[1].spotify=true;assert.match(validate(cfg),/jednego stylu/)
})

import {revisedEnd,nextClock} from '../src/schedule.ts'
import {embed,provider,validURL} from '../src/links.ts'

test('immediate hybrid start, first change across midnight, then anchor to the new grid',()=>{
  const cfg=plan('hybrid',10,20)
  cfg.firstChange='00:05'
  const now=new Date(2026,1,1,23,56,30).getTime()
  const b=first(cfg,now)
  assert.equal(b.from,now)
  assert.equal(b.end-now,8.5*minute)
  const late=following(cfg,b,b.end+2*minute)
  assert.equal(late.end-late.from,18*minute)
  assert.equal(following(cfg,late,late.end).end,late.end+10*minute)
  cfg.firstChange=''
  assert(validate(cfg))
  assert.equal(nextClock('22:00',start+35000),start+35000)
})

test('shortening active block takes effect on the current song, without a second song',()=>{
  const cfg=plan('blocks',20,10)
  const {p,at,created}=scenario(cfg)
  at(11)
  const next=plan('blocks',10,15)
  p.apply(next,revisedEnd(next,p.block,p.now))
  assert(p.waiting)
  assert.equal(created.length,1)
  assert(p.deck.media.playing)
  const finish=p.deck.media.onended
  at(12);finish();finish()
  assert.equal(p.block.side,1)
  assert.equal(p.block.end,start+27*minute)
  assert.equal(created.length,2)
})

test('edits update the upcoming change and preserve the playing set',()=>{
  const {p,at}=scenario()
  at(20);p.deck.media.onended()
  const same=p.deck.media
  same.currentTime=83
  at(24);p.apply(p.plan,revisedEnd(p.plan,p.block,p.now,'22:25'))
  assert.equal(p.deck.media,same)
  at(25);assert(!same.playing)
  assert.equal(p.block.end,start+45*minute)
  at(45);p.deck.media.onended()
  assert.equal(p.deck.media,same)
  assert.equal(same.currentTime,83)
})

test('fixed times reject crossing the subsequent slot and keep its original wall time',()=>{
  const cfg=plan('fixed')
  const b=first(cfg,start)
  assert(Number.isNaN(revisedEnd(cfg,b,start,'22:40')))
  assert(Number.isNaN(revisedEnd(cfg,b,start,'22:45')))
  const end=revisedEnd(cfg,b,start,'22:31')
  assert.equal(following(cfg,{...b,end},end).end,start+40*minute)
})

test('saved links preserve parameters and never embed arbitrary sites',()=>{
  const link='https://soundcloud.com/dj/mix?secret_token=example&t=80'
  assert.equal(new URL(embed(link)).searchParams.get('url'),link)
  assert.equal(provider('https://www.mixcloud.com/user/set/'),'Mixcloud')
  assert.equal(new URL(embed('https://www.mixcloud.com/user/set/')).searchParams.get('feed'),'/user/set/')
  assert.equal(embed('https://soundcloud.com.example.org/user/set'),'')
  assert.equal(embed('https://fakesoundcloud.com/user/set'),'')
  assert.equal(validURL('https://example.org/set?a=1'),true)
  assert.equal(validURL('javascript:alert(1)'),false)
  assert.equal(validURL('file:///D:/music.mp3'),false)
})

test('online rotation waits for confirmation and ignores late responses after stop',async()=>{
  for(const stop of [false,true]){
    let ack,local=0,t=start
    const cfg=plan('blocks',1,1)
    cfg.styles[0]={name:'A',link:{name:'A',url:'https://mixcloud.com/user/set/'},minutes:1,set:true,tracks:[]}
    const audio=()=>({currentTime:42,play:()=>Promise.resolve(),load(){},removeAttribute(){},pause(){}})
    const p=new Player(cfg,()=>{local++;return audio()},()=>{},()=>t,undefined,()=>({...audio(),park:()=>new Promise(resolve=>{ack=resolve})}))
    p.tick();t+=minute;p.tick();p.tick()
    assert.equal(p.state,'switching');assert.equal(local,0)
    if(stop)await p.stop()
    ack();await Promise.resolve()
    assert.equal(local,stop?0:1)
    assert.equal(p.state,stop?'stopped':'playing')
  }
})

import {Rotation,sorted,move,mergeTracks,isAudio} from '../src/queue.ts'
import {SpotifyDeck} from '../src/spotify.ts'

test('folder entries, numerical sorting, manual order and appending without duplicates',()=>{
  const files=['10. Życie.mp3','2. Cisza.WAV','okładka.png','2.mp3.bak','mix.FLAC']
    .filter(isAudio).map(name=>({name,path:name}))
  const tracks=sorted(files)
  assert.deepEqual(tracks.map(t=>t.name),['2. Cisza.WAV','10. Życie.mp3','mix.FLAC'])
  assert.deepEqual(move(tracks,2,0),[tracks[2],tracks[0],tracks[1]])
  assert.equal(mergeTracks(tracks,files).length,3)
  assert.equal(tracks[0].name,'2. Cisza.WAV')
})

test('shuffle covers every entry once and never repeats across rounds',()=>{
  for(const size of [1,2,3,17,100]){
    const queue=new Rotation({shuffle:true,tracks:Array(size)})
    let prev=-1
    for(let i=0;i<100;i++){
      const heard=new Set()
      for(let j=0;j<size;j++){
        assert.equal(queue.position,j+1)
        if(size>1)assert.notEqual(queue.index,prev)
        heard.add(queue.index)
        prev=queue.index
        queue.advance()
      }
      assert.equal(heard.size,size)
    }
  }
})

test('second style can start all three modes without swapping tracks or durations',()=>{
  for(const mode of ['blocks','fixed','hybrid']){
    const cfg=plan(mode,10,20)
    cfg.startSide=1
    const {p,at}=scenario(cfg)
    assert.equal(p.deck.media.path,'1X')
    assert.deepEqual(preview(cfg,p.block,4).map(b=>b.side),[1,0,1,0])
    at(20)
    assert.equal(p.deck.media.path,'0X')
    if(mode!=='fixed')assert.equal(p.block.end,start+30*minute)
  }
  const cfg=plan('hybrid',10,20)
  cfg.firstChange='22:06'
  cfg.startSide=1
  const {p,at}=scenario(cfg)
  assert.equal(p.block.side,1)
  at(6)
  assert.equal(p.block.end,start+16*minute)
})

test('two shuffled styles keep separate rounds through pauses and style changes',()=>{
  const cfg=plan('blocks',10,10)
  cfg.styles.forEach(s=>s.shuffle=true)
  const {p,at}=scenario(cfg)
  const a=p.deck.media.path
  at(10);p.deck.media.onended()
  const b=p.deck.media
  p.pause();p.resume();assert.equal(p.deck.media,b)
  at(20);assert.notEqual(p.deck.media.path,a)
  at(30);p.deck.media.onended()
  assert.equal(p.deck.media,b)
  p.next();assert.notEqual(p.deck.media.path,b.path)
})

test('saved set survives live reordering and changing shuffle',()=>{
  const cfg=plan('blocks',10,20)
  cfg.startSide=1
  const {p,at}=scenario(cfg)
  const set=p.deck.media
  set.currentTime=345
  const draft=structuredClone(cfg)
  draft.styles[1].tracks.reverse()
  draft.styles[1].shuffle=true
  p.apply(draft,p.block.end)
  at(20);at(30);p.deck.media.onended()
  assert.equal(p.deck.media,set)
  assert.equal(p.deck.index,1)
  assert.equal(p.deck.media.currentTime,345)
})

test('set fade and Studio level use separate gains, without changing block boundaries',async()=>{
  for(const seconds of [1,3,8]){
    const cfg=plan('blocks',10,20)
    cfg.startSide=1;cfg.fade=true;cfg.fadeSeconds=seconds
    const {p,at}=scenario(cfg)
    const media=p.deck.media
    await Promise.resolve()
    p.setLevel(1,.7)
    assert.equal(media.volume,0)
    at(seconds/120);assert.equal(media.volume,.35)
    at(1);assert.equal(media.volume,.7)
    at(20-seconds/120);assert.equal(media.volume,.35)
    at(20);assert.equal(p.block.side,0);assert.equal(p.deck.media.volume,1)
  }
})

test('Spotify detects a repeated title at a reported wrap and parks before the other style',async()=>{
  let t=start
  const calls=[]
  const cfg=plan('blocks',1,5);cfg.styles[0].spotify=true
  const p=new Player(cfg,()=>({play:async()=>{},pause(){}}),()=>{},()=>t,async action=>{
    calls.push(action)
    return ['playing','same title',t===start?179:1,180]
  })
  p.tick();await new Promise(r=>setImmediate(r))
  t+=minute;p.tick();await new Promise(r=>setImmediate(r))
  assert.equal(calls.at(-1),'park')
  assert.equal(p.block.side,1)
})

test('Spotify queues a skip while a status request is pending',async()=>{
  let complete
  const calls=[]
  const deck=new SpotifyDeck(action=>{
    calls.push(action)
    return new Promise(resolve=>{complete=resolve})
  },()=>0,()=>false,()=>{},assert.fail)
  deck.play();deck.next();deck.next()
  complete(['playing','test',10,100])
  await Promise.resolve()
  assert.deepEqual(calls,['play','next'])
  complete(['playing','next',0,120])
})

test('buffering never consumes the fade-in or moves the next switch',async()=>{
  const cfg=plan('blocks',10,20)
  cfg.startSide=1;cfg.fade=true;cfg.fadeSeconds=3
  let t=start,ready
  const p=new Player(cfg,()=>({play:()=>new Promise(r=>ready=r),currentTime:0,volume:1}),()=>{},()=>t)
  p.tick()
  t+=4000;p.tick();assert.equal(p.deck.media.volume,0)
  ready();await Promise.resolve()
  t+=1500;p.tick();assert.equal(p.deck.media.volume,.5)
  t+=1500;p.tick();assert.equal(p.deck.media.volume,1)
  assert.equal(p.block.end,start+20*minute)
})

import {estimateBpm,newTempo,rateFor,matching} from '../src/tempo.ts'
test('tempo updates immediately without restarting a song or changing block times',()=>{
  const cfg=plan()
  cfg.styles[0].tempo={...newTempo(),mode:'bpm',target:110,bpms:{'0X':100,'0Y':100}}
  const {p,created,at}=scenario(cfg)
  const song=p.deck.media
  assert.equal(song.playbackRate,1.1)
  assert.equal(song.preservesPitch,true)
  song.currentTime=47
  const draft=structuredClone(cfg)
  draft.styles[0].tempo.target=86
  draft.styles[1].tempo={...newTempo(),mode:'bpm',target:95,bpms:{'1X':100}}
  p.apply(draft,p.block.end)
  assert.equal(created.length,1)
  assert.equal(song.currentTime,47)
  assert.equal(song.playbackRate,.86)
  at(20);assert(p.waiting)
  song.onended()
  assert.equal(p.deck.media.playbackRate,.95)
  at(40);assert.equal(p.deck.media.playbackRate,.86)
})
test('target BPM follows the actual track skips external sources and clamps extreme rates',()=>{
  const cfg=plan(),s=cfg.styles[0]
  s.tempo={...newTempo(),mode:'bpm',target:108,bpms:{'0X':120,'0Y':100}}
  const {p}=scenario(cfg)
  assert.equal(p.deck.media.playbackRate,.9)
  p.next();assert.equal(p.deck.media.playbackRate,1.08)
  assert.equal(rateFor(s,{path:'unknown'}),1)
  assert.equal(rateFor({...s,spotify:true},s.tracks[0]),1)
  assert.equal(rateFor({...s,link:{}},s.tracks[0]),1)
  s.tempo.target=180
  assert.equal(rateFor(s,s.tracks[0]),1.2)
})
test('local BPM estimation on periodic pulses, short clips and silence',()=>{
  const rate=12000
  assert.equal(estimateBpm(new Float32Array(rate*15),rate),0)
  for(const bpm of [60,70,80,96,110,120,128,144,160]){
    const data=new Float32Array(rate*20)
    for(let i=0;i<data.length;i++){
      const t=(i/rate)%(60/bpm)
      data[i]=Math.exp(-t*25)*Math.sin(2*Math.PI*90*t)
    }
    assert.equal(estimateBpm(data.subarray(0,rate*4),rate),0)
    assert(Math.abs(estimateBpm(data,rate)-bpm)<=1,'BPM '+bpm)
  }
})
test('a syncopated 96 BPM groove is not misread as 128 BPM',()=>{
  const rate=12000
  const samples=new Float32Array(rate*20)
  for(let bar=0;bar<8;bar++){
    function tap(beat,hz,volume){
      const from=Math.round((bar*4+beat)*.625*rate)
      for(let i=0;i<2400;i++){
        const t=i/rate
        samples[from+i]+=volume*Math.exp(-t*32)*Math.sin(2*Math.PI*hz*t)
      }
    }
    for(const beat of [0,1.5,2.5])tap(beat,60,.125)
    for(const beat of [0,.75,1.5,3])tap(beat,400,.5)
    for(const beat of [1,3,3.75])tap(beat,200,.055)
  }
  assert.equal(estimateBpm(samples,rate),96)
})
test('automatic beat correction, explicit override and both rate limits',()=>{
  const t={...newTempo(),mode:'bpm',target:70,bpms:{song:140}},track={path:'song'}
  assert.equal(matching(t,track).rate,1)
  assert.equal(matching(t,track).automatic,true)
  t.factors={song:1}
  assert.equal(matching(t,track).result,112)
  t.factors.song=.5;t.target=85
  assert.equal(matching(t,track).result,84)
  t.factors={};t.bpms.song=60;t.target=120
  assert.equal(matching(t,track).rate,1)
  t.factors.song=2;t.bpms.song=35;t.target=70
  assert.equal(matching(t,track).rate,1)
})
test('unreadable files advance once and stop at exhaustion',async()=>{
  const {p,created}=scenario()
  p.deck.media.onerror();await Promise.resolve()
  assert.equal(p.deck.media.path,'0Y')
  p.deck.media.onerror();await Promise.resolve()
  assert.equal(p.state,'error')
  assert.equal(created.length,2)
})
test('optional fallback cannot bounce between two broken sources',async()=>{
  const {p,created}=scenario(plan('blocks'))
  p.fallback=true
  for(let i=0;i<4;i++){p.deck.media.onerror();await Promise.resolve()}
  assert.equal(p.state,'error');assert.equal(p.block.side,1);assert.equal(created.length,4)
})
test('resume restores local playhead, queue and time left in a relative block',()=>{
  const cfg=plan('blocks')
  const {p,at}=scenario(cfg)
  at(8);p.next();p.deck.media.currentTime=41
  const snap=p.checkpoint()
  const restored=new Player(cfg,path=>({path,pause(){},play(){return Promise.resolve()}}),()=>{},()=>start+45*minute)
  restored.restore(snap);restored.tick()
  assert.equal(restored.block.end,start+57*minute)
  assert.equal(restored.deck.media.currentTime,41)
  assert.equal(restored.deck.media.path,'0Y')
})

import {filtered,artwork,lookupURL,remember,positionOf,playTime} from '../src/library.ts'
test('library search combines title, provider and performer, keeping favorites first',()=>{
  const a={name:'Noc',url:'https://www.mixcloud.com/user/noc/'}
  const b={name:'Noc 2',url:'https://soundcloud.com/dj/mix',favorite:true,artist:'DJ Test'}
  assert.deepEqual(filtered([a,b],'noc',false),[b,a])
  assert.deepEqual(filtered([a,b],'test SoUnD',false),[b])
  assert.deepEqual(filtered([a,b],'',true),[b])
  assert.equal(artwork('https://thumbnailer.mixcloud.com.example.org/test'),undefined)
  assert.equal(lookupURL('https://www.mixcloud.com/u/test/?x=1'),'https://api.mixcloud.com/u/test/')
  assert.equal(lookupURL('https://unknown.example/u/test'),'')
  assert.equal(lookupURL('https://soundcloud.com/artist/'),'')
  assert.equal(lookupURL('https://soundcloud.com/artist/sets/playlist'),'')
  assert.equal(playTime(5286),'01:28:06')
})
test('cue positions persist by link and style and can be reset independently',()=>{
  const data=new Map()
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}})
  try{
    const url='https://soundcloud.com/test/mix'
    remember(url,0,45.3);remember(url,1,80.8)
    assert.equal(positionOf(url,0),45);assert.equal(positionOf(url,1),80)
    remember(url,0,0)
    assert.equal(positionOf(url,0),0);assert.equal(positionOf(url,1),80)
    assert.equal(positionOf(url+'2',1),0)
  }finally{if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage}
})
test('Spotify retries transient reads but stops after persistent loss of the media session',async()=>{
  let t=start,down=false,failures=0,calls=[]
  const deck=new SpotifyDeck(async action=>{
    calls.push(action)
    if(down&&action==='read')throw Error('offline')
    return ['playing','Title',5,300]
  },()=>t,()=>false,()=>{},()=>failures++)
  const tick=async()=>{t+=1000;deck.poll();await new Promise(r=>setImmediate(r))}
  deck.play();await tick()
  down=true;await tick();assert.match(deck.hint,/próba 1/)
  down=false;await tick();assert.equal(deck.hint,'')
  down=true;await tick();await tick();assert.equal(failures,0)
  await tick();assert.equal(failures,1);assert.equal(calls.at(-1),'pause')
  assert.equal(calls.filter(s=>s==='play').length,1)
})

import {summarize,detectTempo,songEnvelope} from '../src/sound.ts'
test('stereo peak envelope and gated RMS only attenuate, including with silent intros',()=>{
  const loud=new Float32Array(12000).fill(.5)
  const quiet=new Float32Array(12000).fill(.01)
  const silent=new Float32Array(12000)
  const a=summarize([loud,loud],12000)
  assert.equal(a.peaks.length,160)
  assert.equal(a.duration,1)
  assert.equal(a.gain,10**(-18/20)/.5)
  assert.equal(summarize([quiet],12000).gain,1)
  assert.equal(summarize([silent],12000).gain,1)
  const delayed=new Float32Array(36000)
  delayed.set(loud,24000)
  const b=summarize([new Float32Array(36000),delayed],12000)
  assert.equal(b.peaks[0],0)
  assert.equal(b.peaks[159],.5)
  assert(Math.abs(b.gain-a.gain*Math.SQRT2)<.00001)
  assert.equal(summarize([new Float32Array(100).fill(1)],12000).gain,10**(-12/20))
})
test('multi-window BPM ignores a misleading intro and detects rhythm in the right channel',()=>{
  const rate=12000
  const channel=new Float32Array(120*rate)
  const window=(start,bpm)=>{
    for(let i=start*rate;i<(start+24)*rate;i+=Math.round(60*rate/bpm))channel[i]=.7
  }
  window(9,96);window(48,75);window(86,75)
  const stereo=[new Float32Array(channel.length),channel]
  assert.equal(detectTempo(stereo,rate),75)
  channel.fill(0,86*rate)
  window(86,120)
  assert.equal(detectTempo(stereo,rate),0)
})
test('song fades use media position, preserve the ending and respect short song length',()=>{
  assert.equal(songEnvelope(0,Infinity,1,2),0)
  assert.equal(songEnvelope(1,10,1,2),.5)
  assert.equal(songEnvelope(9,10,1,2),.5)
  assert.equal(songEnvelope(1,2,1,4),1)
  assert.equal(songEnvelope(.8,20,.8,2),.5)
  assert.equal(songEnvelope(10,10,1,2),0)
  const {p,at}=scenario()
  const a=p.deck.media
  a.duration=60
  p.normalize=true;p.songFade=2
  p.sound.set(a.path,{gain:.5})
  a.currentTime=59
  p.setLevel(0,.8)
  at(20)
  assert.equal(a.volume,.2)
  assert.equal(p.block.side,0)
  a.onended()
  assert.equal(p.block.side,1)
  assert.equal(p.deck.media.volume,1)
})
test('Studio applies tempo without discarding queued changes or resetting the clock',()=>{
  const {p}=scenario()
  const queued=structuredClone(p.plan)
  queued.styles[1].name='Updated'
  queued.styles[0].tracks.push({path:'added',name:'added'})
  queued.styles[0].tempo={...newTempo(),bpms:{added:134},factors:{added:.5}}
  const end=p.block.end
  p.apply(queued,end)
  const a=p.deck.media
  a.currentTime=37
  const tempo={...newTempo(),mode:'bpm',target:75,bpms:{'0X':150,'0Y':70}}
  p.setTempo(0,tempo)
  assert.equal(a.playbackRate,1)
  p.setTempo(0,{...tempo,target:72})
  assert.equal(a.playbackRate,.96)
  assert.equal(a.currentTime,37)
  assert.equal(p.block.end,end)
  assert.equal(p.queued.styles[0].tempo.target,72)
  assert.equal(p.queued.styles[1].name,'Updated')
  assert.equal(p.queued.styles[0].tempo.bpms.added,134)
  assert.equal(p.queued.styles[0].tempo.factors.added,.5)
  p.setTempo(1,tempo)
  assert.equal(a.playbackRate,.96)
  assert.equal(p.plan.styles[1].tempo.target,75)
})

import {freshTimes,staleTime,suggestedTime,clock,duration} from '../src/schedule.ts'
test('stale HH:mm cannot accidentally add 1382 minutes, midnight stays valid',()=>{
  const now=start+58*minute
  const fixed=plan('fixed')
  assert(staleTime(fixed,now))
  const safe=freshTimes(fixed,now)
  assert.deepEqual(safe.times,['23:03','23:23','23:43','01:04'])
  assert.equal(first(safe,now).from,now+5*minute)
  const cfg={...plan('hybrid',10,20),firstChange:'22:00'}
  assert.equal(freshTimes(cfg,now).firstChange,'23:08')
  assert(Number.isNaN(revisedEnd(cfg,first(cfg,now),now,'22:00')))
  assert.equal(staleTime({...cfg,firstChange:'00:05'},now),false)
  assert.equal(clock(suggestedTime(start+118*minute,1)),'00:03')
  assert.equal(duration(3601),'01:00:01')
})
test('previous retraces a shuffled round and does not change a deadline',()=>{
  const cfg=plan()
  cfg.styles[0].shuffle=true
  cfg.styles[0].tracks.push({path:'0Z',name:'Z'})
  const {p,at}=scenario(cfg)
  const history=[p.deck.index],end=p.block.end
  for(let n=0;n<11;n++){p.next();history.push(p.deck.index)}
  for(const index of history.slice(0,-1).reverse()){p.previous();assert.equal(p.deck.index,index)}
  for(const index of history.slice(1)){p.next();assert.equal(p.deck.index,index)}
  assert.equal(p.block.end,end)
  const last=p.deck.media
  at(20);p.previous()
  assert.equal(p.deck.media,last)
})
test('track override is immediate, survives pause and cannot leak to the next song',()=>{
  const cfg=plan()
  const t={...newTempo(),mode:'bpm',target:72,bpms:{'0X':120,'0Y':75}}
  cfg.styles[0].tempo=t
  const {p}=scenario(cfg)
  assert.equal(p.rate,1)
  assert.equal(matching(t,cfg.styles[0].tracks[0]).review,true)
  const media=p.deck.media
  media.currentTime=10
  p.setTrackTempo(media,{...t,factors:{'0X':.5}})
  assert.equal(media.playbackRate,1.2)
  assert.equal(media.currentTime,10)
  p.pause();p.resume()
  assert.equal(p.rate,1.2)
  p.setTrackTempo(media)
  assert.equal(p.rate,1)
  p.setTrackTempo(media,{...t,target:63,factors:{'0X':.5}})
  assert.equal(p.rate,1.05)
  p.next()
  p.setTrackTempo(media,{...t,target:64})
  assert.equal(p.rate,.96)
  p.previous()
  assert.equal(p.rate,1)
  assert.equal(p.plan.styles[0].tempo,t)
})
test('Spotify queues previous behind an in-flight command',async()=>{
  const actions=[]
  const deck=new SpotifyDeck(async action=>{
    actions.push(action)
    return ['playing','Title',10,120]
  },()=>0,()=>false,()=>{},assert.fail)
  deck.play();deck.previous()
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(actions,['play','previous'])
})
