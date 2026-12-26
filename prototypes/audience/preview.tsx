import {createRoot} from 'react-dom/client'
import {AudienceDisplay} from '../../src/AudienceDisplay.tsx'
import {duration} from '../../src/schedule.ts'
import '../../src/style.css'

// A silent, standalone sample. Use the arrow keys to preview the other
// style or the last seconds of a song after the planned boundary.
const root=createRoot(document.getElementById('root')!)
let side=1,waiting=false,started=performance.now()
const fullscreen=()=>void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})
const render=():void=>{
  const seconds=(waiting?24:517)-Math.floor((performance.now()-started)/1000)
  if(seconds<=0){side=1-side;waiting=false;started=performance.now();return render()}
  root.render(<AudienceDisplay fullscreen={fullscreen} screen={{
    side,style:side?'Zouk':'Bachata',next:side?'Bachata':'Zouk',plan:side?'Plan 21:50':'Plan 22:10',
    time:duration(seconds),title:waiting?'Do końca utworu':'Do zmiany',status:'Teraz gra',
    progress:100*(1-seconds/(waiting?210:1200))
  }}/>)
}
window.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){side=1-side;waiting=false}
  else if(e.key===' '){waiting=!waiting;e.preventDefault()}
  else return
  started=performance.now()
  render()
})
render()
setInterval(render,1000)
