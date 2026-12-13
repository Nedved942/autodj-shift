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
  for(let i=0;i<samples;i++)buf.writeInt16LE(Math.round(4000*Math.sin(2*Math.PI*hz*i/22050)),44+i*2)
  return {name,mimeType:'audio/wav',buffer:buf}
}
const fs=require('node:fs')
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'shift-session-'))
;(async()=>{
 const b=await launch()
 try{
  const page=await b.newPage({viewport:{width:1240,height:768}})
  page.setDefaultTimeout(20000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.addInitScript(()=>{
    const Native=Audio
    window.players=[]
    window.Audio=class extends Native{constructor(src){super(src);window.players.push(this)}}
  })
  await page.goto(pathToFileURL(path.resolve('portable/index.html')).href)
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  const files=page.locator('input[type=file]')
  await click('Instrukcja')
  await page.getByText('Dodatkowe funkcje',{exact:true}).click()
  await click('Rozumiem')
  const song=path.join(root,'song.wav'),mix=path.join(root,'mix.wav'),bad=path.join(root,'error.wav')
  fs.writeFileSync(song,audio('song.wav',60,220).buffer)
  fs.writeFileSync(mix,audio('mix.wav',60,440).buffer)
  fs.writeFileSync(bad,'invalid')
  await files.nth(0).setInputFiles(bad)
  await files.nth(1).setInputFiles(mix)
  await click('Uruchom automat')
  await page.getByText(/Brak dostępnych plików/).waitFor()
  await files.nth(0).setInputFiles([bad,song])
  await click('Uruchom automat')
  await page.waitForFunction(()=>window.players.some(a=>!a.paused&&a.currentTime>.2))
  await page.evaluate(()=>{window.players.find(a=>!a.paused).currentTime=17})
  await page.waitForFunction(()=>window.players.some(a=>!a.paused&&a.currentTime>17.15))
  await page.reload()
  await click('Odzyskaj sesję')
  await files.nth(0).setInputFiles([song,bad])
  await files.nth(1).setInputFiles(mix)
  await click('Uruchom automat')
  await page.waitForFunction(()=>window.players.some(a=>!a.paused&&a.currentTime>17))
  await click('Zatrzymaj')
  await page.getByRole('dialog').getByText('Zatrzymaj',{exact:true}).click()
  await page.getByRole('button',{name:'Uruchom automat'}).waitFor()
  assert.equal(await page.evaluate(()=>localStorage.getItem('autodj-shift.session.v1')),null)
  await click('Ustawienia')
  await page.getByText(/Historia błędów/).click()
  await page.getByText(/Nie odczytano nagrania/).first().waitFor()
  await click('Wyczyść historię')
  await page.getByText('Historia błędów (0)').waitFor()
  assert.deepEqual(errors,[])
  console.log('Offline preflight, automatic skip, session recovery, clean stop and issue history passed')
 }finally{await b.close();fs.rmSync(root,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1})
