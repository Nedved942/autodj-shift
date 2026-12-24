const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const os=require('node:os')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'autodj-queue-'))
const url=pathToFileURL(path.resolve('portable/index.html')).href
function launch(){
  return chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:process.env.BROWSER_CHANNEL==='chromium-shell'?{}:{channel:'msedge'}),
    args:['--disable-gpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']
  })
}
async function run(native){
  const b=await launch()
  try{
    const p=await b.newPage({viewport:{width:1366,height:768},locale:'pl-PL'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(12000)
    await p.addInitScript(native=>{
      // Run the web directory-input fallback, or simulate only the native
      // file selection bridge. This test never needs access to a music library.
      Object.defineProperty(window,'showDirectoryPicker',{value:undefined})
      // Mock metadata for the synthetic empty directory entries too.
      const create=document.createElement.bind(document)
      document.createElement=(tag,...args)=>tag!=='audio'?create(tag,...args):{
        duration:240,set src(v){queueMicrotask(()=>this.onloadedmetadata?.())},removeAttribute(){},load(){}
      }
      window.played=[]
      window.Audio=class{
        constructor(path){this.path=path;this.duration=240;this.currentTime=2}
        async play(){window.played.push(this)}
        pause(){} load(){} removeAttribute(){}
      }
      if(native){
        window.isTauri=true
        window.__TAURI_INTERNALS__={
          invoke:async(cmd,data)=>{
            if(cmd==='set_party'||cmd==='check_update')return null
            if(cmd==='plugin:dialog|open'){
              window.options=data.options
              return data.options.directory?'C:\\Muzyka':['C:\\Muzyka\\song.wav']
            }
            if(cmd==='plugin:fs|read_dir'){
              const file=name=>({name,isDirectory:false,isFile:true,isSymlink:false})
              if(data.path==='C:\\Muzyka')return [file('10.WAV'),file('2.mp3'),file('cover.jpg'),
                {name:'Sub',isDirectory:true},{name:'Loop',isDirectory:true,isSymlink:true}]
              if(data.path==='C:\\Muzyka\\Sub')return [file('set.flac')]
            }
            throw Error(cmd)
          },
          convertFileSrc:x=>x
        }
      }
    },native)
    await p.goto(url)
    const click=name=>p.getByRole('button',{name,exact:true}).click()
    const folder=p.getByRole('button',{name:'Folder',exact:true}).first()
    if(native)await folder.click()
    else{
      const selected=p.waitForEvent('filechooser')
      await folder.click()
      await (await selected).setFiles(root)
    }
    const modal=p.getByRole('dialog')
    await modal.waitFor()
    const names=()=>modal.locator('li span').allTextContents()
    assert.deepEqual(await names(),['2.mp3','10.WAV','set.flac'])
    await click('Przenieś wyżej 10.WAV')
    assert.deepEqual(await names(),['10.WAV','2.mp3','set.flac'])
    await click('Sortuj A–Z')
    const rows=modal.locator('li')
    await rows.nth(2).dragTo(rows.first())
    assert.deepEqual(await names(),['set.flac','2.mp3','10.WAV'])
    await p.getByLabel('Odtwarzanie losowe',{exact:true}).check()
    if(native)await click('Ustaw jako domyślny')
    await click('Gotowe')
    const random=p.getByRole('button',{name:'Odtwarzanie losowe · Bachata'})
    assert.equal(await random.getAttribute('aria-pressed'),'true')
    await random.click()
    if(native){
      await p.reload()
      await p.getByText('Wczytaj domyślny',{exact:false}).first().click()
      await modal.waitFor()
      await click('Gotowe')
      await p.locator('.local .source').first().click()
      await click('Dodaj pliki')
      await modal.getByText('song.wav').waitFor()
      assert.equal(await p.evaluate(()=>window.options.defaultPath),'C:\\Muzyka')
      await click('Gotowe')
      await p.locator('.local .source').last().click()
      await p.getByText('song.wav',{exact:true}).waitFor()
      assert(!await p.evaluate(()=>window.options.defaultPath))
    }else{
      await p.locator('input[type=file]').last().setInputFiles(path.join(root,'10.WAV'))
    }
    await click('Zacznij od Zouk')
    assert.equal(await p.locator('.rail li strong').first().innerText(),'Zouk')
    await click('Konkretne godziny')
    assert.equal(await p.locator('.manual label span').first().innerText(),'Zouk')
    await click('Bloki czasowe')
    await p.getByLabel('Wyciszaj sety przy zmianie').check()
    const fade=p.getByLabel('Czas przejścia w sekundach')
    assert.equal(await fade.inputValue(),'3')
    await fade.press('ArrowRight')
    await click('Uruchom automat')
    await p.locator('.hero h1').waitFor()
    assert.equal(await p.locator('.hero h1').innerText(),'Zouk')
    await click('Studio')
    const volume=p.getByLabel('Głośność · Zouk')
    await volume.press('Home')
    assert.equal(await p.evaluate(()=>window.played.at(-1).volume),0)
    await click('Live')
    await click('Zmień godzinę');await click('Zmień teraz')
    await p.locator('.hero h1').getByText('Bachata').waitFor()
    if(!native)assert.equal(await p.locator('.track b').innerText(),'set.flac')
    await click('Zatrzymaj');await modal.getByText('Zatrzymaj',{exact:true}).click()
    await p.reload()
    assert.equal(await fade.inputValue(),'4')
    assert.equal(await p.locator('.rail li strong').first().innerText(),'Zouk')
    assert.deepEqual(errors,[])
    console.log(native?'Simulated Windows folder bridge passed':'Browser directory, sorting, shuffle, start side, level and fade passed')
  }finally{await b.close()}
}
;(async()=>{
  fs.mkdirSync(path.join(root,'Sub'))
  for(const name of ['10.WAV','2.mp3','cover.jpg','Sub/set.flac'])fs.writeFileSync(path.join(root,name),'test')
  try{await run(false);await run(true)}
  finally{fs.rmSync(root,{recursive:true,force:true})}
})()
