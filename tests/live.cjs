const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

// Offline fixtures. The browser never contacts either music service.
function fixture(sc){
  return `<script>
  const sc=${sc}
  const out=m=>parent.postMessage(JSON.stringify(sc?m:{...m,mixcloud:'playerWidget'}),'*')
  let position=0
  addEventListener('message',e=>{
    if(e.source!==parent)return
    const m=JSON.parse(e.data)
    if(m.type==='getApi'){out({type:'api',data:{}});return}
    const action=sc?m.method:m.data?.methodName
    const emit=(event,args=[])=>out(sc?{method:event,value:args[0]}:{type:'event',data:{eventName:event,args}})
    if(action==='play'){
      position+=5
      emit('play')
      if(sc){out({method:'getDuration',value:125000});emit('playProgress',[{currentPosition:position*1000}])}
      else emit('progress',[position,125])
    }
    if(action==='pause')emit('pause')
  })
  out(sc?{method:'ready'}:{type:'ready'})
  </script>`
}

;(async()=>{
 const b=await chromium.launch({
   ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:process.env.BROWSER_CHANNEL==='chromium-shell'?{}:{channel:'msedge'}),
   args:['--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']
 })
 try{
   const p=await b.newPage({viewport:{width:1366,height:768},timezoneId:'Europe/Warsaw',serviceWorkers:'block'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(10000)
   await p.route(/^https?:/,route=>{
     const u=new URL(route.request().url())
     if(!['w.soundcloud.com','player-widget.mixcloud.com'].includes(u.hostname))return route.abort()
     return route.fulfill({contentType:'text/html',body:fixture(u.hostname==='w.soundcloud.com')})
   })
   await p.addInitScript(()=>{
     if(window===window.top){
       window.now=+new Date(2026,11,12,23,52,30)
       Date.now=()=>window.now
     }
   })
   await p.goto(pathToFileURL(path.resolve('portable/index.html')).href)
   const click=name=>p.getByRole('button',{name,exact:true}).click()
   const fill=(label,value)=>p.getByLabel(label,{exact:true}).fill(value)
   const change=async time=>{
     await click('Zmień godzinę')
     await fill('Najbliższa zmiana',time)
     await click('Wprowadź zmiany')
   }
   for(const [i,url] of ['https://soundcloud.com/dj/test?a=1&b=2','https://mixcloud.com/sample/test/'].entries()){
     await p.getByRole('button',{name:'Set z linku',exact:true}).nth(i).click()
     await fill('Link do nagrania',url)
     await fill('Nazwa na liście','Test '+i)
     await click('Zapisz link')
     await click('Użyj seta')
   }
   await click('Hybrydowy');await click('Graj od razu')
   await fill('Pierwsza zmiana','00:05')
   assert.match(await p.locator('.rail').innerText(),/00:25/)
   await click('Uruchom automat')
   await p.getByText(/SoundCloud · 00:05/).waitFor()
   await change('23:54')
   assert.equal(await p.locator('.upcoming time').innerText(),'23:54')
   await click('Oś czasu')
   assert.match(await p.locator('.rail').innerText(),/00:14/)
   await p.evaluate(()=>window.now+=90000)
   await p.getByText(/Mixcloud · 00:05/).waitFor()
   await click('Edytuj plan')
   await fill('Minuty 2','10')
   await click('Wprowadź zmiany')
   assert.equal(await p.locator('.upcoming time').innerText(),'00:04')
   await click('Zmień godzinę');await click('Zmień teraz')
   await p.getByText(/SoundCloud · 00:10/).waitFor()
   await click('Pauza');await click('Wznów')
   await p.getByText(/SoundCloud · 00:15/).waitFor()
   await click('Zatrzymaj');await p.getByRole('dialog').getByText('Zatrzymaj',{exact:true}).click()
   await p.locator('#widgets iframe').first().waitFor({state:'detached'})
   await p.reload()
   await p.getByText('Test 0',{exact:true}).click()
   assert.equal(await p.locator('.bookmarks .grow b').count(),2)
   assert.equal(await p.getByLabel('Link do nagrania').inputValue(),'https://soundcloud.com/dj/test?a=1&b=2')
   assert.deepEqual(errors,[])
   console.log('Live timing, bookmarks and simulated widget rotation passed')
 }finally{await b.close()}
})()
