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
;(async()=>{
 const b=await launch()
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  p.setDefaultTimeout(20000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    const Native=Audio
    window.media=[]
    window.Audio=class extends Native{constructor(src){super(src);window.media.push(this)}}
    if(!localStorage.getItem('autodj-shift.plan.v1'))
      localStorage.setItem('autodj-shift.plan.v1',JSON.stringify({
        styles:[{name:'Bachata',minutes:17,tracks:[],set:false},{name:'Zouk',minutes:12,tracks:[],set:true}],
        mode:'blocks',times:['22:00','22:17'],fade:true,fadeSeconds:5,startSide:1
      }))
  })
  await p.goto(pathToFileURL(path.resolve('portable/index.html')).href)
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const field=name=>p.getByLabel(name,{exact:true})
  const files=p.locator('input[type=file]')
  assert.equal(await field('Minuty 1').inputValue(),'17')
  assert.equal(await field('Czas przejścia w sekundach').inputValue(),'5')
  assert.equal(await field('Zacznij od Zouk').getAttribute('aria-pressed'),'true')
  await click('Zacznij od Bachata')
  const wav=audio('Puls.wav',30,440)
  for(let i=0;i<30*22050;i++){
    const t=(i/22050)%.5
    const j=44+i*2
    wav.buffer.writeInt16LE(wav.buffer.readInt16LE(j)+Math.round(18000*Math.exp(-t*26)*Math.sin(2*Math.PI*85*t)),j)
  }
  await files.nth(0).setInputFiles(wav)
  await files.nth(1).setInputFiles(audio('Set.wav',30,330))
  await click('Tempo · Bachata')
  await field('Suwak BPM').press('Home')
  await field('Suwak BPM').press('ArrowRight')
  assert.equal(await field('Suwak BPM').inputValue(),'61')
  await click('Sprawdź utwory')
  await p.getByText(/Wykryto BPM dla/).waitFor()
  assert.equal(await field('BPM · Puls.wav').inputValue(),'120')
  await p.getByText('Auto · 120 → 60 BPM').waitFor()
  await field('Rytm · Puls.wav').selectOption('1')
  await p.getByText('Limit −20%').waitFor()
  await click('Docelowe BPM')
  const target=p.getByRole('spinbutton',{name:'Docelowe BPM'})
  await target.fill('132')
  await click('Zastosuj tempo')
  await click('Profile')
  await field('Nazwa profilu').fill('Piątek')
  await click('Zapisz profil')
  await click('Ustawienia')
  await field('Domyślne minuty 1').fill('14')
  await field('Pokaż oś czasu od razu w widoku Live').check()
  await click('Zapisz ustawienia')
  assert.equal(await field('Minuty 1').inputValue(),'17')
  await click('Profile')
  await click('Nowa impreza')
  await click('Utwórz nową')
  assert.equal(await field('Minuty 1').inputValue(),'14')
  await click('Profile')
  await click('Wczytaj profil Piątek')
  assert.equal(await field('Minuty 1').inputValue(),'17')
  assert.equal(await field('Czas przejścia w sekundach').inputValue(),'5')
  await click('Uruchom automat')
  await p.locator('.timeline').waitFor()
  await p.waitForFunction(()=>window.media.some(a=>!a.paused&&a.currentTime>.25))
  assert.deepEqual(await p.evaluate(()=>{
    const a=window.media.find(a=>!a.paused)
    window.song=a
    return [a.playbackRate,a.preservesPitch]
  }),[1.1,true])
  await click('Edytuj plan')
  await click('Tempo · Bachata')
  await field('Suwak BPM').press('Home')
  await click('Zastosuj tempo')
  assert.equal(await p.evaluate(()=>window.song.playbackRate),1.1)
  await click('Wprowadź zmiany')
  assert(await p.evaluate(()=>window.song.playbackRate===.8&&!window.song.paused&&window.song.currentTime>.25))
  await p.reload()
  await click('Profile')
  await click('Wczytaj profil Piątek')
  assert.equal(await field('Tempo · Bachata').textContent(),'132 BPM')
  await click('Profile')
  const pending=p.waitForEvent('download')
  await click('Eksportuj profil Piątek')
  const download=await pending
  const data=JSON.parse(require('node:fs').readFileSync(await download.path(),'utf8'))
  assert.deepEqual(data.plan.styles[0].order,['file:Puls.wav'])
  await p.locator('.profiles input[type=file]').setInputFiles({name:'Friday.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  await p.getByRole('button',{name:'Wczytaj profil Piątek (2)',exact:true}).waitFor()
  await click('Aktualizuj')
  await click('Anuluj')
  await click('Usuń profil Piątek')
  await click('Usuń profil')
  assert.equal(await p.getByRole('button',{name:'Wczytaj profil Piątek',exact:true}).count(),0)
  assert.deepEqual(errors,[])
  console.log('Legacy settings, profiles, tempo detection and live pitch controls passed')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
