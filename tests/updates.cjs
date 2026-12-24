const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const url=pathToFileURL(path.resolve('portable/index.html')).href
;(async()=>{
 const b=await chromium.launch({
   ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:process.env.BROWSER_CHANNEL==='chromium-shell'?{}:{channel:'msedge'}),
   args:['--disable-gpu']
 })
 try{
   const p=await b.newPage({viewport:{width:1024,height:690}})
   p.setDefaultTimeout(7500)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route(/^https?:/,r=>r.abort())
   const click=name=>p.getByRole('button',{name,exact:true}).click()
   const summary=()=>p.locator('.updates summary').click()
   const close=()=>p.locator('.settings').getByRole('button',{name:'Zamknij',exact:true}).click()
   await p.goto(url)
   await click('Ustawienia')
   assert.equal(await p.locator('.updates').count(),0)
   await p.addInitScript(()=>{
     window.isTauri=true
     window.calls=[]
     const create=document.createElement.bind(document)
     document.createElement=(tag,...args)=>tag!=='audio'?create(tag,...args):{
       duration:180,set src(v){queueMicrotask(()=>this.onloadedmetadata?.())},removeAttribute(){},load(){}
     }
     window.Audio=class{
       constructor(){this.currentTime=2;this.volume=1;this.duration=180}
       async play(){}pause(){}load(){}removeAttribute(){}
     }
     window.__TAURI_INTERNALS__={
       convertFileSrc:x=>x,
       invoke:async(cmd,data)=>{
         window.calls.push([cmd,data])
         if(cmd==='check_update'){
           if(window.offline)throw 'Brak internetu'
           return data.preview?{version:'0.9.0',preview:true,size:3000000,digest:'a'.repeat(64)}:null
         }
         if(cmd==='plugin:dialog|open')return ['C:\\Muzyka\\track.wav']
         if(cmd==='set_party'){window.active=data.active;return}
         if(cmd==='download_update'&&window.corrupt)throw 'Odrzucono zmieniony plik'
         if(cmd==='install_update')throw 'Anulowano instalację'
       }
     }
   })
   await p.reload()
   await click('Aktualizacje')
   await p.getByRole('button',{name:/Pobierz 2,9 MB/}).click()
   await p.getByText('Suma SHA-256 zgodna z GitHubem').waitFor()
   assert.equal(await p.evaluate(()=>window.calls.some(([k])=>k==='install_update')),false)
   await click('Zamknij i zainstaluj')
   await p.getByText('Anulowano instalację').waitFor()
   const channel=p.getByRole('combobox',{name:'Kanał aktualizacji'})
   await channel.selectOption('stable')
   await click('Sprawdź teraz')
   await p.getByText('Brak nowszego wydania dla tego kanału.').waitFor()
   await p.evaluate(()=>window.offline=true)
   await click('Sprawdź teraz')
   await p.getByText('Brak internetu',{exact:true}).waitFor()
   await p.evaluate(()=>{window.offline=false;window.corrupt=true})
   await channel.selectOption('preview')
   await click('Sprawdź teraz')
   await p.getByRole('button',{name:/Pobierz 2,9 MB/}).click()
   await p.getByText('Odrzucono zmieniony plik').waitFor()
   assert.equal(await p.getByText('Zamknij i zainstaluj').count(),0)
   await p.getByLabel('Sprawdzaj przy uruchomieniu').uncheck()
   await p.reload()
   await click('Ustawienia');await summary()
   assert.equal(await p.evaluate(()=>window.calls.some(([k])=>k==='check_update')),false)
   await p.getByLabel('Sprawdzaj przy uruchomieniu').check()
   await p.getByLabel('Pobieraj w tle przed imprezą').check()
   await close()
   await p.reload()
   await p.getByText(/gotowe do instalacji/).waitFor()
   assert.equal(await p.evaluate(()=>window.calls.some(([k])=>k==='install_update')),false)
   await click('Później')
   for(const button of await p.locator('.local .source').all())await button.click()
   await click('Uruchom automat')
   await click('Pauza')
   assert.equal(await p.evaluate(()=>window.active),true)
   await click('Edytuj plan')
   assert.equal(await p.locator('.updates,.update-note').count(),0)
   await click('Anuluj')
   await click('Zatrzymaj');await p.getByRole('dialog').getByText('Zatrzymaj',{exact:true}).click()
   await p.getByText('Zaplanuj imprezę').waitFor()
   assert.equal(await p.evaluate(()=>window.active),false)
   assert.deepEqual(errors,[])
   console.log('Update channels, manual consent, auto download, failures and Live interlock passed')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
