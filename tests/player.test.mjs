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
