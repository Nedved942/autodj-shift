import {SetPicker} from './SetPicker.tsx'
import {WidgetMedia} from './widget.ts'
import {provider} from './links.ts'
import {revisedEnd,minute} from './schedule.ts'
import favicon from '../assets/brand/Ikony/Shift-Waves.svg?inline'
import {useEffect,useRef,useState, type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {AudioLines,CalendarClock,Check,ChevronRight,FolderOpen,Info,ListMusic,Minus,Pause,PenLine,Play,Plus,SkipForward,Square,X} from 'lucide-react'
import logo from '../assets/brand/Logo/AutoDJ-Shift-skrot.svg'
import {Player} from './player.ts'
import {clock,duration,first,preview,validate,type Block,type Plan,type Style,type Track} from './schedule.ts'
import {spotify,createMedia,desktop,extensions,nativeFiles,readPlan,savePlan,webFiles} from './files.ts'
import './style.css'

const modes={blocks:'Bloki czasowe',fixed:'Konkretne godziny',hybrid:'Hybrydowy'}
const tip={
  blocks:'Każdy styl otrzyma pełny czas od chwili, gdy zacznie grać.',
  hybrid:'Po dokończeniu piosenki następny blok będzie krótszy. Godziny pozostają bez zmian.',
  fixed:'Po ostatniej zmianie muzyka gra do zatrzymania automatu.'
}

function Ribbon(){
  return <svg className="ribbon" viewBox="0 0 430 140" preserveAspectRatio="none" fill="none" stroke="var(--accent)" aria-hidden="true">
    {Array.from({length:28},(_,j)=>{
      const v=j/27
      return <path key={j} d={`M-25 ${86-v*24} C 100 ${12+84*v} 145 ${160-65*v} 245 ${67-29*v} S 345 ${33+118*v} 467 ${54-32*v}`} opacity={.25+v*.54}/>
    })}
  </svg>
}

function Modal({children,close,label,wide=false}:{children:ReactNode;close:()=>void;label:string;wide?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} aria-label={label} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}}>
    {children}
  </dialog>
}

function Timeline({rows,plan,player}:{rows:Block[];plan:Plan;player?:Player}){
  const b=rows[0]
  return <ol className="rail">{rows.map((r,k)=>{
    const style=player&&k===0?player.style:plan.styles[r.side]
    const day=new Date(r.from).toDateString()!==new Date(b.from).toDateString()
    return <li key={k} data-i={r.side} aria-current={player&&k===0?'time':undefined}>
      <time>{clock(r.from)}{day&&<sup> +1</sup>}{player&&k===0&&<small> teraz</small>}</time>
      <strong title={style.name}>{style.name||'Styl '+(r.side+1)}</strong>
      {player&&k===0&&isFinite(b.end)&&<i style={{width:Math.min(100,Math.max(0,100*(player.now-b.from)/(b.end-b.from)))+'%'}}/>}
    </li>
  })}</ol>
}

function StyleCard({style,index,change,editing}:{editing:boolean;style:Style;index:number;change:(s:Style)=>void}){
  const [picker,pickSet]=useState(false)
  const [dialog,setDialog]=useState(false)
  const [message,setMessage]=useState('')
  const file=useRef<HTMLInputElement>(null)
  function commit(tracks:Track[]){
    if(tracks.length){change({...style,tracks});setMessage('')}
  }
  async function pick(){
    if(!desktop){file.current?.click();return}
    try{commit(await nativeFiles())}catch{setMessage('Nie udało się otworzyć okna wyboru plików.')}
  }
  const tracks=style.tracks
  return <article className="card" data-i={index}>
    <Ribbon/>
    <div className="tag"><i className="dot"/> Styl {index+1}</div>
    <label className="title"><input value={style.name} maxLength={24} aria-label={'Nazwa stylu '+(index+1)}
      onChange={e=>change({...style,name:e.target.value})} onFocus={e=>e.target.select()}/><PenLine size={15}/></label>
    <input hidden ref={file} type="file" multiple accept={extensions.map(ext=>'.'+ext).join(',')}
      onChange={e=>{if(e.target.files)commit(webFiles(e.target.files));e.target.value=''}}/>
    <div className="switch types">
      <button disabled={editing} aria-pressed={!style.spotify&&!style.link} onClick={()=>{setMessage('');change({...style,spotify:false,link:undefined})}}>Pliki lokalne</button>
      {desktop&&<button disabled={editing} aria-pressed={!!style.spotify} onClick={()=>{setMessage('');change({...style,spotify:true,link:undefined,set:false})}}>Spotify Desktop · beta</button>}
      <button disabled={editing} aria-pressed={!!style.link} onClick={()=>pickSet(true)}>Set z linku</button>
    </div>
    {picker&&<Modal label="Set z linku" close={()=>pickSet(false)}>
      <SetPicker current={style.link} close={()=>pickSet(false)} select={link=>{
        setMessage('');change({...style,link,spotify:false,set:true});pickSet(false)
      }}/>
    </Modal>}
    {style.link?<button className="source" onClick={()=>pickSet(true)}><AudioLines className="color"/><span><b>{style.link.name}</b>
      <small>{provider(style.link.url)} · beta · zmień set</small></span><ChevronRight/></button>:style.spotify?<button className="source" onClick={async()=>{
      try{const [state,title]=await spotify('read')
        setMessage(state!=='paused'||!title?'Wstrzymaj Spotify przed uruchomieniem automatu.':'Wykryto Spotify · '+(title||'brak tytułu'))
      }catch(e){setMessage(String(e))}
    }}><AudioLines className="color"/><span><b>Sprawdź Spotify</b><small>Włącz playlistę na tym komputerze i wstrzymaj ją.</small></span><ChevronRight/></button>:
    <button className="source" onClick={()=>tracks.length?setDialog(true):pick()}>
      <FolderOpen className="color" size={26}/><span><b>{tracks.length?tracks[0].name:'Wybierz muzykę'}</b>
      <small>{tracks.length?'Pliki lokalne · '+tracks.length+' w kolejce':'Pliki z komputera · jeden lub kilka'}</small></span><ChevronRight size={17}/></button>}
    {message&&<p role={message.startsWith('Wykryto')?'status':'alert'}>{message}</p>}
    <div className="row controls">
      <select disabled={!!style.spotify||!!style.link} aria-label={'Rodzaj muzyki '+(index+1)} value={style.set?'set':'song'} onChange={e=>change({...style,set:e.target.value==='set'})}>
        <option value="song">Dokończ utwór</option><option value="set">Set · pauza i wznów</option>
      </select>
      <div className="length">
        <button aria-label="Skróć o 5 min" onClick={()=>change({...style,minutes:Math.max(1,style.minutes-5)})}><Minus/></button>
        <input aria-label={'Minuty '+(index+1)} type="number" min={1} max={180} value={style.minutes||''} onFocus={e=>e.target.select()} onChange={e=>change({...style,minutes:Number(e.target.value)})}/>
        <span>min</span><button aria-label="Wydłuż o 5 min" onClick={()=>change({...style,minutes:Math.min(180,style.minutes+5)})}><Plus/></button>
      </div>
    </div>
    {dialog&&!style.spotify&&<Modal label="Kolejka" close={()=>setDialog(false)}>
      <div className="row"><h2>Kolejka · {style.name}</h2><button aria-label="Zamknij" onClick={()=>setDialog(false)}><X/></button></div>
      <p>Pliki są odtwarzane w pętli w kolejności z listy.</p>
      <ol className="files">{tracks.map((t,i)=><li key={t.path+i}><div className="row"><span>{i+1}. {t.name}</span>
        <button disabled={tracks.length===1} aria-label={'Usuń '+t.name} onClick={()=>commit(tracks.filter((_,k)=>k!==i))}><X/></button></div></li>)}</ol>
      <div className="row"><button onClick={pick}><FolderOpen/> Zmień pliki</button><button className="primary" onClick={()=>setDialog(false)}>Gotowe</button></div>
    </Modal>}
  </article>
}

type SetupProps={initial:Plan;player?:Player;close?:()=>void;accept:(p:Plan,end:number)=>void}
function Setup({initial,player,close,accept}:SetupProps){
  const [form,set]=useState(initial)
  const [err,error]=useState('')
  const [manual,setManual]=useState<string>()
  const [opened]=useState(player?.block.index)
  const autoStart=form.firstChange!==undefined
  const problem=validate(form,false)
  const now=player?.now??Date.now()
  const b=player?.block
  const adjusted=b && (manual!==undefined || initial.styles[b.side].minutes!==form.styles[b.side].minutes)
  const end=b?(adjusted?revisedEnd(form,b,now,manual):b.end):0
  const rows=problem||Number.isNaN(end)?[]:preview(form,b?{...b,end}:first(form,now))
  const change=(p:Partial<Plan>)=>{error('');set({...form,...p})}
  const submit=()=>{
    const msg=validate(form)
    if(msg){error(msg);return}
    if(player && !isFinite(player.block.end)){error('Ostatni blok już trwa. Zatrzymaj automat, aby ustawić nowy plan.');return}
    if(player && (opened!==player.block.index||player.state==='switching')){error('Właśnie zmienił się styl. Otwórz edycję ponownie.');return}
    if(Number.isNaN(end)){error('Wpisz poprawną godzinę przed kolejnym punktem planu.');return}
    accept(form,end)
  }
  function timeField(i:number){
    return <input type="time" aria-label={'Godzina '+(i+1)} value={form.times[i]} disabled={!!player}
      onChange={e=>{const times=[...form.times];times[i]=e.target.value;change({times})}}/>
  }
  const next=first(form,now).from
  return <div className={'setup stack '+form.mode}>
    <div className="row lead"><div><h1>{player?'Edytuj plan':'Zaplanuj imprezę'}</h1>
      <p>{player?'Czas zmieni się po zatwierdzeniu. Piosenka dogra do końca.':'Wybierz muzykę i ustal, jak często zmieniać styl.'}</p></div>
      <label className="fade"><input type="checkbox" checked={form.fade} onChange={e=>change({fade:e.target.checked})}/>Wyciszaj sety przy zmianie</label>
    </div>
    <div className="cards">{form.styles.map((style,i)=><StyleCard key={i} editing={!!player} style={style} index={i} change={item=>{
      if(b?.side===i&&form.styles[i].minutes!==item.minutes)setManual(undefined)
      const styles:Plan['styles']=[...form.styles];styles[i]=item;change({styles})
    }}/>)}</div>
    <section className="panel stack">
      <div className="row"><h2>Harmonogram</h2>
      <div className="switch">{(Object.keys(modes) as Plan['mode'][]).map(m=>
        <button key={m} disabled={!!player} aria-pressed={form.mode===m} onClick={()=>change({mode:m})}>{modes[m]}</button>)}</div>
      </div>
      {b?<div className="row timing">
        <label>Najbliższa zmiana<input type="time" aria-label="Najbliższa zmiana" value={manual??clock(end)} onChange={e=>{setManual(e.target.value);error('')}}/></label>
        <small>{boundaryHint(now,end,!!player?.style.set)}</small>
      </div>:form.mode==='hybrid'&&<div className="row timing">
        <div className="switch"><button aria-pressed={!autoStart} onClick={()=>{change({firstChange:undefined})}}>Start o godzinie</button>
        <button aria-pressed={autoStart} onClick={()=>{change({firstChange:clock(now+form.styles[0].minutes*minute)})}}>Graj od razu</button></div>
        {autoStart?<label>Pierwsza zmiana<input type="time" aria-label="Pierwsza zmiana" value={form.firstChange??''} onChange={e=>change({firstChange:e.target.value})}/></label>
          :<label>Start {timeField(0)}</label>}
      </div>}
      {form.mode==='fixed'&&!player?<div className="manual">{form.times.map((_,i)=>
        <label key={i} data-i={i%2}><span className="color">{form.styles[i%2].name}</span>{timeField(i)}</label>)}
        {!player&&<><button aria-label="Usuń godzinę" disabled={form.times.length<=2} onClick={()=>change({times:form.times.slice(0,-1)})}><Minus/></button>
        <button aria-label="Dodaj godzinę" disabled={form.times.length>=48} onClick={()=>{
          const [h,m]=form.times.at(-1)!.split(':').map(Number)
          change({times:[...form.times,clock(new Date().setHours(h,m+20,0,0))]})
        }}><Plus/></button></>}</div>:rows.length>0&&<Timeline rows={rows} plan={form} player={player}/>}
      {form.mode!=='blocks'&&!player&&!problem&&<small>{form.mode==='hybrid'&&autoStart?'Start od razu · '+boundaryHint(now,first(form,now).end,form.styles[0].set):next>now?'Start '+(new Date(next).toDateString()===new Date(now).toDateString()?'dzisiaj':'jutro')+' o '+clock(next):'Start od razu'}</small>}
    </section>
    <div className="row bottom">
      {err||problem?<p role="alert">{err||problem}</p>:<div className="hint"><Info/>{tip[form.mode]}</div>}
      <div className="flex">{close&&<button onClick={close}>Anuluj</button>}
      <button className="primary" onClick={submit}>{player?<><Check/>Wprowadź zmiany</>:<><Play fill="currentColor"/>Uruchom automat</>}</button></div>
    </div>
  </div>
}

function boundaryHint(now:number,end:number,set:boolean){
  if(!Number.isFinite(end))return 'Sprawdź godzinę zmiany.'
  if(end<=now)return set?'Zmiana od razu':'Zmiana po tym utworze'
  return 'Zmiana '+(new Date(end).toDateString()===new Date(now).toDateString()?'dzisiaj':'jutro')+' o '+clock(end)+(set?'':' lub po końcu piosenki')
}

function ChangeTime({p,close}:{p:Player;close:()=>void}){
  const [index]=useState(p.block.index)
  const [time,setTime]=useState(clock(Math.max(p.now,p.block.end)))
  const now=p.now
  const target=revisedEnd(p.queued??p.plan,p.block,now,time)
  const stale=index!==p.block.index||p.state==='switching'
  function apply(end:number){
    if(stale||!Number.isFinite(end))return
    p.apply(p.queued??p.plan,end)
    close()
  }
  return <Modal label="Zmień godzinę" close={close}>
    <div className="row"><h2>Najbliższa zmiana</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <p>{p.style.name} → {(p.queued??p.plan).styles[1-p.block.side].name}</p>
    <div className="flex change-time">
      <button aria-label="5 minut wcześniej" onClick={()=>setTime(clock(Math.max(now,target-5*minute)))}>−5 min</button>
      <input type="time" aria-label="Najbliższa zmiana" value={time} onChange={e=>setTime(e.target.value)}/>
      <button aria-label="5 minut później" onClick={()=>setTime(clock((Number.isFinite(target)?target:now)+5*minute))}>+5 min</button>
    </div>
    <p role={stale||!Number.isFinite(target)?'alert':undefined}>{stale?'Styl już się zmienił. Otwórz okno ponownie.':Number.isFinite(target)?boundaryHint(now,target,p.style.set):'Wybierz godzinę przed kolejnym punktem planu.'}</p>
    <div className="row"><button disabled={stale} onClick={()=>apply(now)}>{p.style.set?'Zmień teraz':'Po tym utworze'}</button>
      <button className="primary" disabled={stale||!Number.isFinite(target)} onClick={()=>apply(target)}>Wprowadź zmiany</button></div>
  </Modal>
}

function Deck({p,i}:{p:Player;i:number}){
  const style=p.plan.styles[i],deck=p.decks[i],media=style.spotify?p.spotify:deck.media
  const current=media?.currentTime||0,total=media?.duration||0
  return <section className="card deck" data-i={i}>
    <div className="flex"><div className="disc"/><div className="grow">
      <div className="tag">{p.block.side===i?'Aktywny styl':'W kolejce'}</div><h2>{style.name}</h2>
      <p className="clip">{style.spotify?p.spotify?.title||'Spotify Desktop':style.link?.name||style.tracks[deck.index].name}</p></div></div>
    <progress max={total||1} value={current}/><div className="row"><time>{duration(current)}</time><time>{total?duration(total):'—'}</time></div>
  </section>
}

function Live({p,stop}:{p:Player;stop:()=>void}){
  const [studio,view]=useState(false),[expanded,expand]=useState(false)
  const [changing,changeTime]=useState(false)
  const [editing,edit]=useState(false),[confirm,ask]=useState(false)
  const b=p.block,i=b.side,style=p.style,audio=style.spotify?p.spotify:p.deck.media
  const nextPlan=p.queued??p.plan
  const rows=preview(nextPlan,b)
  const scheduled=p.state==='scheduled', paused=p.state==='paused',failed=p.state==='error'
  const remaining=audio&&Number.isFinite(audio.duration)?audio.duration-audio.currentTime:NaN
  const count=scheduled?(b.from-p.now)/1000:p.waiting?remaining:(b.end-p.now)/1000
  const title=scheduled?'Do startu':p.waiting?'Do końca utworu':Number.isFinite(b.end)?'Do zmiany':'Ostatni blok'
  const info=p.waiting?'Czekam na koniec utworu'+(Number.isFinite(remaining)?' · ok. '+clock(p.now+remaining*1000):''):
    style.set?'Pauza na granicy bloku':'Dokończ bieżący utwór'
  const switching=p.state==='switching'
  const status=p.loading?'Ładowanie seta':switching?'Wstrzymuję set':scheduled?'Oczekiwanie na start':failed?'Błąd odtwarzania':paused?'Pauza':'Automat aktywny'
  const nextStyle=nextPlan.styles[1-i]
  const percent=Number.isFinite(b.end)?Math.min(100,Math.max(0,(p.now-b.from)/(b.end-b.from)*100)):0
  const counter=<div className="counter"><small>{title}</small><strong>{duration(count)}</strong><small>Plan {clock(scheduled?b.from:b.end)}</small></div>
  return <>
    <Header status={status}><div className="switch"><button aria-pressed={!studio} onClick={()=>view(false)}>Live</button><button aria-pressed={studio} onClick={()=>view(true)}>Studio</button></div><time>{clock(Date.now())}</time></Header>
    <div className={'stack '+(expanded?'expanded':'')}>
      {studio?<div className="studio"><div className="stack"><Deck p={p} i={0}/><Deck p={p} i={1}/></div>
        <div className="panel stack">{counter}<p>{info}</p><h2>Plan zmian</h2><Timeline rows={rows} plan={nextPlan} player={p}/></div></div>:<>
        <section className="hero" data-i={i}><Ribbon/><div className="grow">
          <div className="tag"><AudioLines/>{scheduled?'Pierwszy styl':failed?'Problem z odtwarzaniem':p.loading?'Ładowanie seta':paused?'Pauza':'Teraz gra'}</div>
          <h1 className="clip" title={style.name} style={{fontSize:style.name.length>9?'clamp(34px,4.6vw,65px)':undefined}}>{style.name}</h1>
          <div className="flex track"><ListMusic/><div className="grow"><b className="clip">{style.spotify?p.spotify?.title||'Spotify Desktop':style.link?.name||style.tracks[p.deck.index].name}</b>
          <small>{style.link?provider(style.link.url):style.spotify?'Spotify Desktop':(style.set?'Set ':'Utwór ')+(p.deck.index+1)+' z '+style.tracks.length} · {duration(audio?.currentTime||0)} / {duration(audio?.duration??NaN)}</small></div></div>
        </div><div className="dial"><svg viewBox="0 0 220 220"><circle r="102" cx="110" cy="110" stroke="#282938"/><circle r="102" cx="110" cy="110" stroke="var(--accent)" strokeLinecap="round" pathLength={100} strokeDasharray={percent+' 100'}/></svg>{counter}</div></section>
        <section className="row upcoming" data-i={1-i}><div className="flex grow"><time>{clock(b.end)}</time><div className="grow"><div className="tag">Następnie</div><h2 className="clip">{rows.length>1?nextStyle.name:'Koniec planu · gramy dalej'}</h2></div></div><div className="hint"><Info/>{rows.length>1?info:'Do zatrzymania automatu'}</div></section>
        {expanded&&<section className="panel stack timeline"><div className="row"><h3>Oś czasu</h3><small>{b.from-b.planned>=1000?'Plan '+clock(b.planned)+' · start '+clock(b.from):'Planowane godziny'}</small></div>
        <Timeline rows={rows} plan={nextPlan} player={p}/></section>}
      </>}
      {failed&&<p role="alert">{p.error}</p>}
      {p.loading&&<p>Jeśli odtwarzanie nie ruszy samo, kliknij ▶ w odtwarzaczu poniżej.</p>}
      <div className="flex transport">
        {!scheduled&&!switching&&<><button className="primary" onClick={()=>failed||paused?p.resume():p.pause()}>{paused||failed?<Play/>:<Pause/>}{failed?'Ponów':paused?'Wznów':'Pauza'}</button>
        {style.link&&failed&&isFinite(b.end)&&<button onClick={()=>p.skipUnavailableSet()}>Pomiń set</button>}
        {(!style.link&&!(style.spotify&&failed)&&(!style.set||failed||style.tracks.length>1))&&<button disabled={paused} onClick={()=>p.next()}><SkipForward/>Następny utwór</button>}</>}
        {!studio&&<button aria-expanded={expanded} onClick={()=>expand(!expanded)}><CalendarClock/>Oś czasu</button>}
        {!scheduled&&!switching&&isFinite(b.end)&&<button onClick={()=>changeTime(true)}><CalendarClock/>Zmień godzinę</button>}
        {!scheduled&&!switching&&isFinite(b.end)&&<button onClick={()=>edit(true)}><PenLine/>Edytuj plan</button>}
        <button className="danger" onClick={()=>ask(true)}><Square fill="currentColor"/>{scheduled?'Anuluj start':'Zatrzymaj'}</button>
      </div>
    </div>
    {changing&&<ChangeTime p={p} close={()=>changeTime(false)}/>}
    {editing&&<Modal wide label="Edytuj plan" close={()=>edit(false)}>
      <div className="tag">{status} · {style.name} · {duration(count)}</div>
      <Setup player={p} initial={nextPlan} close={()=>edit(false)} accept={(plan,end)=>{p.apply(plan,end);savePlan(plan);edit(false)}}/>
    </Modal>}
    {confirm&&<Modal label="Zatrzymaj automat" close={()=>ask(false)}>
      <h2>{scheduled?'Anulować start?':'Zatrzymać automat?'}</h2><p>Wrócisz do konfiguracji z zachowanym planem.</p>
      <div className="row"><button onClick={()=>ask(false)}>Wróć</button><button className="danger" onClick={stop}>{scheduled?'Anuluj start':'Zatrzymaj'}</button></div>
    </Modal>}
  </>
}

function Header({children,status}:{children?:ReactNode;status:string}){
  return <header><img src={logo} alt="AutoDJ Shift"/><span className="status"><i className="dot"/>{status}</span>
    <div className="flex">{children??<small>v0.2.0 · {desktop?'Windows':'Przeglądarka'}</small>}</div></header>
}
function App(){
  const [plan,setPlan]=useState(readPlan)
  const [player,setPlayer]=useState<Player|null>(null)
  const [warning,warn]=useState('')
  const [,redraw]=useState(0)
  const starting=useRef(false)
  useEffect(()=>{
    if(!player)return
    const id=setInterval(()=>{player.tick();redraw(v=>v+1)},150)
    return ()=>clearInterval(id)
  },[player])
  async function start(next:Plan){
    if(starting.current)return
    starting.current=true
    try { await launch(next) } finally { starting.current=false }
  }
  async function launch(next:Plan){
    if(next.styles.some(s=>s.spotify)){
      try{
        const [status,title]=await spotify('read')
        if(status!=='paused'||!title){warn('Uruchom utwór w Spotify Desktop na tym komputerze i wstrzymaj go przed startem.');return}
      }catch(e){warn(String(e));return}
    }
    warn('')
    if(!savePlan(next))warn('Nie udało się zapisać ustawień na tym urządzeniu.')
    const p=new Player(next,createMedia,()=>redraw(v=>v+1),Date.now,spotify,link=>new WidgetMedia(link))
    setPlayer(p)
    p.tick()
  }
  return <main>
    {player?<Live p={player} stop={async()=>{await player.stop();setPlan(player.queued??player.plan);setPlayer(null)}}/>:
      <><Header status="Przed startem"/><Setup initial={plan} accept={start}/>
      {!desktop&&<p className="foot">Wersja przeglądarkowa · Po ponownym otwarciu wybierz pliki jeszcze raz.</p>}</>}
    {warning&&<p className="warning" role="alert">{warning}</p>}
  </main>
}
const fav=document.createElement("link")
fav.rel="icon"
fav.href=favicon
document.head.append(fav)
createRoot(document.getElementById('root')!).render(<App/>)
