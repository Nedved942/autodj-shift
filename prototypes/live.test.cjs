// Run the embedded prototype with a simulated DOM and a manually advanced clock.
const { join } = require('node:path')
const { runInNewContext } = require('node:vm')
const assert=require('node:assert/strict')
const fs=require('node:fs')
let dom={},storage={}
const localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}
const document={querySelector:s=>dom[s]??=({innerHTML:'',style:{},value:'',addEventListener(){},setAttribute(){},children:[],dataset:{},open:false,showModal(){this.open=true},close(){this.open=false},querySelector(){return this},replaceChildren(){}}),querySelectorAll:()=>[],addEventListener(){}}
const setInterval=()=>{},setTimeout=()=>{}

const html=fs.readFileSync(join(__dirname,'AutoDJ-Shift-Live.html'),'utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)
assert.ok(script,'Missing prototype script')
function testTimeline(){
  plan=clone(base);session=null;draft=null
  change('start')
  assert(root.innerHTML.includes('aria-expanded="false"'))
  assert(root.innerHTML.includes('id="liveTimeline" hidden'))
  const initial=clone(session)
  change('timeline')
  assert.deepEqual(session,initial)
  assert(root.innerHTML.includes('aria-expanded="true"'))
  assert.equal(timelineData().list.length,6)
  assert.deepEqual(timelineData().list.map(x=>hm(x.t/60)),['22:00','22:20','22:40','23:00','23:20','23:40'])
  advance(600);assert.equal(playedPercent(session),50)
  change('pause');assert(liveTimeline().includes('Pauza'));change('pause')
  change('screen1');assert(!root.innerHTML.includes('liveTimeline'));change('screen0');assert(timelineOpen)
  change('edit');change('less1');assert.equal(timelineData().list[2].t,81600);change('cancel')
  change('skip');assert.equal(timelineData().delay,120)
  assert.match(liveTimeline(),/Plan 22:20 · koniec utworu ok. 22:22/)
  change('skip');assert.match(liveTimeline(),/Plan 22:20 · start 22:22/);assert.equal(timelineData().list[1].t,81600)
  change('skip');assert.equal(session.pos[1],1080)
  change('edit');change('less1');change('apply')
  assert.equal(timelineData().list[2].t,83700)
  assert.equal(timelineData().list[1].t,82800)
  change('timeline');assert(!timelineOpen);change('timeline')
  plan=clone(base);plan.mode=0;begin();advance(1200)
  assert.equal(timelineData().list[1].t,80520);assert.equal(timelineData().list[2].t,81720)
  advance(120);assert.equal(session.end,81720)
  plan=clone(base);plan.mode=1;plan.manual=[1430,10,30,50];begin()
  assert.equal(timelineData().list.length,4)
  assert.match(liveTimeline(),/00:10 <sup title="Następny dzień">\+1/)
  advance(6000);assert.equal(timelineData().list.length,1);assert.match(liveTimeline(),/Ostatni blok/);assert.doesNotMatch(liveTimeline(),/Infinity|NaN|undefined/)
  plan.styles[1].name='<strong onclick="x()">';assert(!liveTimeline().includes('<strong onclick'))
  console.log('Live timeline passed, including edits, manual end, midnight and late starts')
}
runInNewContext(script[1]+'\n;('+testTimeline.toString()+')()', {
  document,localStorage,setTimeout,setInterval,clearTimeout,assert,console,URL
}, { timeout: 5000 })
