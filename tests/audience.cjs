const assert=require('node:assert/strict')
const { chromium }=require('playwright-core')
const launch=()=>chromium.launch({
  ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : process.env.BROWSER_CHANNEL==='chromium-shell'?{}:{channel:'msedge'}),
  args:['--autoplay-policy=no-user-gesture-required','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']
})
// Generate small WAV fixtures. Advance only the wall clock, never the media playhead.
const {pathToFileURL}=require('url')
const path=require('path')
const audio=(name,sec)=>{
  const samples=Math.floor(sec*22050),buf=Buffer.alloc(samples*2+44)
  buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(22050,24);buf.writeUInt32LE(44100,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(samples*2,40)
  return {name,mimeType:'audio/wav',buffer:buf}
}
;(async()=>{
let b=await launch()
try{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.addInitScript(()=>{
   const Native=Audio
   window.media=[]
   window.Audio=class extends Native{constructor(src){super(src);if(src)window.media.push(this)}}
   const original=Date.now.bind(Date);window.jump=0;Date.now=()=>original()+window.jump
 })
 await p.goto(pathToFileURL(path.resolve('portable/index.html')).href)
 await p.bringToFront()
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const files=p.locator('input[type=file]')
 await files.nth(0).setInputFiles([audio('secret 01.wav',60),audio('secret 02.wav',60)])
 await files.nth(1).setInputFiles(audio('secret mix.wav',30))
 await click('Tempo · Bachata');await p.getByLabel('Suwak BPM').press('Home')
 await click('Zastosuj tempo')
 await p.locator('.bpms').waitFor()
 await click('Zastosuj tempo')
 await click('Uruchom automat')
 await p.locator('.hero').waitFor()
 assert.equal(await p.getByText(/Brak pomiaru BPM/).count(),0)
 const pop=p.waitForEvent('popup')
 await click('Ekran dla sali')
 const monitor=await pop
 monitor.setDefaultTimeout(12000)
 await monitor.locator('.aud-style').waitFor()
 for(const [width,height] of [[560,330],[300,200],[1280,720]]){
   await monitor.setViewportSize({width,height})
   assert.equal(await monitor.locator('.aud-style').innerText(),'Bachata')
   assert.equal(await monitor.locator('.aud-next b').innerText(),'Zouk')
   assert(await monitor.locator('.aud-next').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight))
 }
 await p.bringToFront()
 await click('Następny utwór')
 await click('Poprzedni utwór')
 assert((await p.locator('.track').innerText()).includes('01.wav'))
 await click('Studio')
 await p.getByText(/Brak pomiaru BPM/).waitFor()
 await click('Instrukcja')
 await click('Rozumiem')
 await click('Tylko ten utwór')
 await p.getByLabel('BPM pliku',{exact:true}).fill('120')
 await p.getByLabel('Cel utworu').fill('72')
 await p.getByLabel('Rytm',{exact:true}).selectOption('0.5')
 await click('Zastosuj do utworu')
 await p.evaluate(()=>window.jump+=21*60000)
 await monitor.getByText('Do końca utworu',{exact:true}).waitFor()
 assert.match(await monitor.locator('.aud-clock strong').innerText(),/^00:(?:[0-4]\d|50)$/)
 assert(!(await monitor.locator('body').innerText()).includes('secret'))
 assert.equal(await p.evaluate(()=>window.media.at(-1).playbackRate),1.2)
 await click('Zatrzymaj'); await p.getByRole('dialog').getByText('Zatrzymaj',{exact:true}).click()
 await p.getByRole('button',{name:'Uruchom automat'}).waitFor()
 await p.waitForTimeout(300)
 assert(monitor.isClosed())
 assert.deepEqual(errors,[])
 console.log('Previous, Studio-only notice, per-track override and separate audience countdown passed')
}finally{await b.close()}
})()
