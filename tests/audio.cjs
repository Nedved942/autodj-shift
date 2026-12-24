const assert=require('node:assert/strict')
const { chromium }=require('playwright-core')
const launch=()=>chromium.launch({
  ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : process.env.BROWSER_CHANNEL==='chromium-shell'?{}:{channel:'msedge'}),
  args:['--autoplay-policy=no-user-gesture-required','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']
})
// Generate small WAV fixtures. Advance only the wall clock, never the media playhead.
const {pathToFileURL}=require('url')
const path=require('path')
const audio=(name,sec,hz)=>{
  const samples=Math.floor(sec*22050),buf=Buffer.alloc(samples*2+44)
  buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(22050,24);buf.writeUInt32LE(44100,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(samples*2,40)
  for(let i=0;i<samples;i++)buf.writeInt16LE(Math.round(600*Math.sin(2*Math.PI*hz*i/22050)),44+i*2)
  return {name,mimeType:'audio/wav',buffer:buf}
}
;(async()=>{
let b=await launch()
try{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 p.setDefaultTimeout(30000)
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
 const media=()=>p.evaluate(()=>window.media.map(a=>[a.currentTime,a.paused,a.duration]))
 await click('Uruchom automat')
 await p.locator('[role=alert]').waitFor()
 const files=p.locator('input[type=file]')
 await files.nth(0).setInputFiles([audio('bachata 01.wav',3.6,220),audio('bachata 02.wav',3.6,330)])
 await files.nth(1).setInputFiles(audio('zouk mix.wav',30,440))
 await p.getByLabel('Minuty 1').fill('1')
 await p.getByLabel('Minuty 2').fill('1')
 await click('Uruchom automat')
 await p.waitForFunction(()=>window.media[0]?.currentTime>.25)
 console.log('Playing first WAV',await media())
 await p.evaluate(()=>window.jump+=60000)
 await p.getByText('Czekam na koniec',{exact:false}).first().waitFor()
 await click('Oś czasu')
 await p.waitForFunction(()=>window.media[1]?.currentTime>.4)
 console.log('Set after real ended event',await media())
 await click('Studio')
 await click('Live')
 await click('Edytuj plan')
 await p.getByLabel('Nazwa stylu 1').fill('Salsa')
 await click('Anuluj')
 assert((await p.locator('body').innerText()).includes('Bachata'))
 await click('Pauza')
 const hold=(await media())[1]
 await p.waitForTimeout(300)
 assert.equal(hold[0],(await media())[1][0])
 await click('Wznów')
 await p.waitForTimeout(350)
 await p.evaluate(()=>window.jump+=60000)
 await p.waitForFunction(()=>window.media[2]?.currentTime>.3)
 const pos=(await media())[1][0]
 console.log('Preserved set position',pos)
 assert((await p.locator('.track').innerText()).includes('02.wav'))
 await p.evaluate(()=>window.jump+=60000)
 await p.waitForFunction(()=>window.media[1]?.paused===false)
 await p.waitForTimeout(300)
 assert((await media())[1][0]>pos)
 console.log('Set resumed',await media())
 await click('Zatrzymaj'); await p.getByRole('dialog').getByText('Zatrzymaj',{exact:true}).click()
 assert((await media()).every(a=>a[1]))
 await p.reload()
 assert.equal(await p.getByLabel('Minuty 1').inputValue(),'1')
 assert.deepEqual(errors,[])
 console.log('browser integration passed')
}finally{await b.close()}
})()
