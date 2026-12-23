const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const sc='https://soundcloud.com/dj/test',mc='https://www.mixcloud.com/user/show/'

// Provider-like iframes exercise the app's postMessage boundary offline.
function frame(mix,deny){
  return `<script>
   const mix=${mix},deny=${deny}
   let at=0
   function send(message){parent.postMessage(JSON.stringify(mix?{...message,mixcloud:'playerWidget'}:message),'*')}
   function emit(name,args=[]){send(mix?{type:'event',data:{eventName:name,args}}:{method:name,value:args[0]})}
   function progress(){emit(mix?'progress':'playProgress',mix?[at,4000]:[{currentPosition:at*1000}])}
   window.advance=pos=>{at=pos;progress()}
   window.finish=()=>emit(mix?'ended':'finish')
   window.fail=()=>emit('error')
   addEventListener('message',e=>{
     if(e.source!==parent)return
     const m=JSON.parse(e.data)
     if(m.type==='getApi'){send({type:'api',data:{}});return}
     const cmd=mix?m.data.methodName:m.method
     if(cmd==='play'){emit('play');progress()}
     if(cmd==='pause')emit('pause')
     if(cmd==='seekTo')window.advance(m.value/1000)
     if(cmd==='seek'){
       if(!deny)at=m.data.args[0]
       send({type:'methodResponse',data:{methodId:m.data.methodId,value:!deny}})
     }
   })
   send(mix?{type:'ready'}:{method:'ready'})
   </script>`
}

;(async()=>{
 const b=await chromium.launch({
   ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:process.env.BROWSER_CHANNEL==='chromium-shell'?{}:{channel:'msedge'}),
   args:['--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']
 })
 try{
   const p=await b.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(18000)
   let deny=false,calls=0
   await p.route(/^https?:/,route=>{
     const u=new URL(route.request().url())
     if(['w.soundcloud.com','player-widget.mixcloud.com'].includes(u.hostname))
       return route.fulfill({contentType:'text/html',body:frame(u.hostname.includes('mixcloud'),deny)})
     if(['soundcloud.com','api.mixcloud.com'].includes(u.hostname)){
       calls++
       return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:u.hostname==='soundcloud.com'?
         {title:'Night',author_name:'DJ Example'}:{name:'Fiesta',audio_length:4000,user:{name:'Dancer'}}})
     }
     return route.abort()
   })
   const click=name=>p.getByRole('button',{name,exact:true}).click()
   const stop=async()=>{
     await click('Zatrzymaj');await p.getByRole('dialog').getByText('Zatrzymaj',{exact:true}).click()
     await p.getByRole('button',{name:'Uruchom automat'}).waitFor()
   }
   const switchNow=async()=>{await click('Zmień godzinę');await click('Zmień teraz')}
   const current=()=>p.frameLocator('.webdeck:not(.idle) iframe').locator('body')
   const run=fn=>current().evaluate(fn)
   const start=async()=>{await click('Uruchom automat');await p.getByText('Automat aktywny',{exact:true}).waitFor()}
   await p.goto(pathToFileURL(path.resolve('portable/index.html')).href)
   for(const [i,url] of [sc,mc].entries()){
     await p.getByRole('button',{name:'Set z linku',exact:true}).nth(i).click()
     await p.getByLabel('Link do nagrania').fill(url)
     assert.equal(calls,i)
     await click('Pobierz opis')
     await p.getByText(/Pobrano dane nagrania/).waitFor()
     await click('Zapisz link')
     if(i===1){
       await click('Ulubiony · Fiesta');await click('Ulubione')
       assert.equal(await p.locator('.bookmarks b').count(),1)
       await click('Ulubione')
       await p.getByLabel('Szukaj w zapisanych setach').fill('Example sound')
       assert.deepEqual(await p.locator('.bookmarks b').allTextContents(),['Night'])
     }
     await click('Użyj seta')
   }
   await start()
   await run(()=>window.advance(93))
   await p.getByText(/SoundCloud · 01:33/).waitFor()
   await switchNow()
   await p.getByText(/Mixcloud · 00:00/).waitFor()
   await run(()=>window.advance(124))
   await p.getByText(/Mixcloud · 02:04/).waitFor()
   await stop()
   await p.reload()
   await start()
   await p.getByText(/SoundCloud · 01:33/).waitFor()
   assert.equal(await p.locator('#widgets iframe').count(),1)
   await run(()=>window.fail())
   await click('Ponów')
   await p.getByText(/SoundCloud · 01:33/).waitFor()
   await switchNow()
   await p.getByText(/Mixcloud · 02:04/).waitFor()
   await stop()
   deny=true
   await click('Zacznij od Zouk')
   await startWithDenial()
   async function startWithDenial(){
     await click('Uruchom automat')
     await p.getByText(/nie potwierdził przewinięcia/).waitFor()
     assert.equal(await p.locator('#widgets iframe').count(),0)
     await click('Od początku')
     await p.getByText('Automat aktywny',{exact:true}).waitFor()
     await p.getByText(/Mixcloud · 00:00/).waitFor()
   }
   await run(()=>window.advance(42))
   await p.getByText(/Mixcloud · 00:42/).waitFor()
   await run(()=>window.finish())
   await p.getByText(/Mixcloud · 00:00/).waitFor()
   await stop()
   const cues=await p.evaluate(()=>JSON.parse(localStorage.getItem('autodj-shift.cues.v1')))
   assert.deepEqual(cues.map(c=>[c.url,c.seconds]),[[sc,93]])
   assert.deepEqual(errors,[])
   console.log('Library, metadata consent, persistent seek, failure recovery, refused seek and natural finish passed')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
