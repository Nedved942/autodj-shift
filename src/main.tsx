import {useUpdates,UpdatePanel,partyLock} from './Updates.tsx'
import {Audience,AudienceButton,audienceId} from './Audience.tsx'
import {Guide} from './Guide.tsx'
import {Waveform} from './Waveform.tsx'
import {prepareSound} from './analysis.ts'
import type {SoundCache} from './sound.ts'
import {inspect} from './check.ts'
import {recordIssue} from './history.ts'
import {protect,interrupted,clearSession,sameQueue,type Session} from './session.ts'
import {TempoPanel} from './TempoPanel.tsx'
import {TrackTempo} from './TrackTempo.tsx'
import type {Media} from './player.ts'
import {tempoLabel,keyFor,matching,round} from './tempo.ts'
import {Profiles} from './Profiles.tsx'
import {Settings} from './Settings.tsx'
import {preferences} from './preferences.ts'
import {BookOpen,Gauge,Library,Settings as Gear} from 'lucide-react'
import {LocalSource} from './LocalSource.tsx'
import {labelOf,playTime,positionOf,remember} from './library.ts'
import {SetPicker,Cover} from './SetPicker.tsx'
import {WidgetMedia} from './widget.ts'
import {provider} from './links.ts'
import {freshTimes,staleTime,suggestedTime,revisedEnd,minute,sideAt} from './schedule.ts'
import favicon from '../assets/brand/Ikony/Shift-Waves.svg?inline'
import {useEffect,useRef,useState, type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {AudioLines,CalendarClock,Check,ChevronRight,Info,ListMusic,Minus,Pause,PenLine,Play,Plus,SkipBack,SkipForward,Square,X} from 'lucide-react'
import logo from '../assets/brand/Logo/AutoDJ-Shift-skrot.svg'
import {Player} from './player.ts'
import {clock,duration,first,preview,validate,type Block,type Plan,type Style} from './schedule.ts'
import {spotify,createMedia,desktop,readPlan,savePlan,releaseUnused} from './files.ts'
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

function StyleCard({style,index,change,editing,starts,choose}:{starts:boolean;choose:()=>void;editing:boolean;style:Style;index:number;change:(s:Style)=>void}){
  const [tempo,openTempo]=useState(false)
  const [picker,pickSet]=useState(false)
  const [message,setMessage]=useState('')
  const cue=style.link?positionOf(style.link.url,index):0
  return <article className="card" data-i={index}>
    <Ribbon/>
    <div className="row style-head"><div className="tag"><i className="dot"/> Styl {index+1}</div>
      {!editing&&<button className="first-style" aria-pressed={starts} aria-label={'Zacznij od '+style.name} onClick={choose}>
        {starts?<Check/>:<Play/>}{starts?'Gra pierwszy':'Zacznij tutaj'}
      </button>}
    </div>
    <div className="flex name-tempo"><label className="title"><input value={style.name} maxLength={24} aria-label={'Nazwa stylu '+(index+1)}
      onChange={e=>change({...style,name:e.target.value})} onFocus={e=>e.target.select()}/><PenLine size={15}/></label>
      {!style.spotify&&!style.link&&<button className="speed-button" aria-label={'Tempo · '+style.name} onClick={()=>openTempo(true)}>
        <Gauge/>{tempoLabel(style)}</button>}
    </div>
    {tempo&&<Modal label={'Tempo · '+style.name} close={()=>openTempo(false)}>
      <TempoPanel style={style} close={()=>openTempo(false)} save={tempo=>{change({...style,tempo});openTempo(false)}}/>
    </Modal>}
    <div className="switch types">
      <button disabled={editing} aria-pressed={!style.spotify&&!style.link} onClick={()=>{setMessage('');change({...style,spotify:false,link:undefined})}}>Pliki lokalne</button>
      {desktop&&<button disabled={editing} aria-pressed={!!style.spotify} onClick={()=>{setMessage('');change({...style,spotify:true,link:undefined,set:false})}}>Spotify Desktop · beta</button>}
      <button disabled={editing} aria-pressed={!!style.link} onClick={()=>pickSet(true)}>Set z linku</button>
    </div>
    {picker&&<Modal label="Set z linku" close={()=>pickSet(false)}>
      <SetPicker side={index} current={style.link} close={()=>pickSet(false)} select={link=>{
        setMessage('');change({...style,link,spotify:false,set:true});pickSet(false)
      }}/>
    </Modal>}
    {style.link?<button className="source" onClick={()=>pickSet(true)}><AudioLines className="color"/><span><b>{style.link.name}</b>
      <small>{provider(style.link.url)}{cue>0?' · od '+playTime(cue):''} · zmień set</small></span><ChevronRight/></button>:style.spotify?<button className="source" onClick={async()=>{
      try{const [state,title,position,total]=await spotify('read')
        setMessage(state!=='paused'||!title?'Wstrzymaj Spotify przed uruchomieniem automatu.':'Wykryto Spotify · '+title+(total>0?' · '+duration(position)+' / '+duration(total):' · brak informacji o czasie'))
      }catch(e){setMessage(String(e))}
    }}><AudioLines className="color"/><span><b>Sprawdź Spotify</b><small>Włącz playlistę na tym komputerze i wstrzymaj ją.</small></span><ChevronRight/></button>:
    <LocalSource style={style} index={index} change={change}/>}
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
  </article>
}

type SetupProps={updates?:ReturnType<typeof useUpdates>;initial:Plan;player?:Player;close?:()=>void;accept:(p:Plan,end:number)=>void}
function Setup({initial,player,close,accept,updates}:SetupProps){
  const [form,set]=useState(()=>player?initial:freshTimes(initial,Date.now()))
  const [expandedUpdates,expandUpdates]=useState(false)
  const [panel,setPanel]=useState<'profiles'|'settings'|'guide'|null>(null)
  const [current,setCurrent]=useState('')
  const [revision,refresh]=useState(0)
  const dismiss=()=>setPanel(null)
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
  const [work,wait]=useState<{controller:AbortController;status:string}>()
  const submit=async()=>{
    const msg=validate(form)
    if(msg){error(msg);return}
    if(!player&&staleTime(form,Date.now())){
      set(freshTimes(form,Date.now()))
      error('Podana godzina już minęła. Sprawdź proponowany termin i zatwierdź ponownie.')
      return
    }
    if(player && !isFinite(player.block.end)){error('Ostatni blok już trwa. Zatrzymaj automat, aby ustawić nowy plan.');return}
    if(player && (opened!==player.block.index||player.state==='switching')){error('Właśnie zmienił się styl. Otwórz edycję ponownie.');return}
    if(Number.isNaN(end)){error('Wpisz poprawną godzinę przed kolejnym punktem planu.');return}
    if(player?.normalize){
      const pending=form.styles.flatMap(s=>s.link||s.spotify?[]:s.tracks).filter(t=>!player.sound.has(t.path))
      const controller=new AbortController()
      for(const [i,t] of pending.entries()){
        wait({controller,status:'Analizuję dźwięk · '+(i+1)+' / '+pending.length})
        await prepareSound(t,player.sound,controller.signal)
        if(controller.signal.aborted){wait(undefined);return}
      }
      wait(undefined)
      if(opened!==player.block.index||player.state==='switching'){error('Zmienił się styl. Otwórz edycję ponownie.');return}
    }
    if(player&&manual!==undefined&&Number.isNaN(revisedEnd(form,player.block,player.now,manual))){
      error('Podana godzina już minęła. Wybierz nową godzinę.');return
    }
    accept(form,end)
  }
  function timeField(i:number){
    return <input type="time" aria-label={'Godzina '+(i+1)} value={form.times[i]} disabled={!!player}
      onChange={e=>{const times=[...form.times];times[i]=e.target.value;change({times})}}/>
  }
  const next=first(form,now).from
  return <>
    {!player&&<Header status="Przed startem">
      <button aria-label="Instrukcja" title="Instrukcja" onClick={()=>setPanel('guide')}><BookOpen/><span>Instrukcja</span></button>
      <button aria-label="Profile"  onClick={()=>setPanel('profiles')}><Library/>Profile{current&&<span className="clip profile-tag" title={current}>{current}</span>}</button>
      <button aria-label="Ustawienia" onClick={()=>{expandUpdates(false);setPanel('settings')}}><Gear/><span>Ustawienia</span></button>
    </Header>}
    {updates?.notification&&<div className="update-note row">
      <span>AutoDJ Shift {updates.notification.version} · {updates.phase==='ready'?'gotowe do instalacji':'dostępna aktualizacja'}</span>
      <div className="flex"><button onClick={()=>{expandUpdates(true);setPanel('settings')}}>Aktualizacje</button>
      <button onClick={()=>updates.ignore(updates.notification!.version)}>Później</button></div>
    </div>}
    {work&&<Modal label="Analiza plików" close={()=>work.controller.abort()}>
      <div className="stack"><span role="status">{work.status}</span><button onClick={()=>work.controller.abort()}>Anuluj</button></div>
    </Modal>}
    {panel==='guide'&&<Modal label="Instrukcja" close={dismiss}><Guide close={dismiss}/></Modal>}
    {panel==='profiles'&&<Modal label="Profile imprez" close={dismiss}>
      <Profiles plan={form} current={current} saved={setCurrent} close={dismiss}
        load={(plan,name)=>{set(freshTimes(plan,Date.now()));setCurrent(name);error('');refresh(n=>n+1);dismiss()}}/>
    </Modal>}
    {panel==='settings'&&<Modal label="Ustawienia" close={dismiss}>
      <Settings updates={updates&&<UpdatePanel updates={updates} expanded={expandedUpdates}/>} plan={form} close={dismiss} save={(fade,seconds)=>{
        if(fade!==undefined)change({fade,fadeSeconds:seconds})
        refresh(n=>n+1);dismiss()
      }}/>
    </Modal>}
  <div className={'setup stack '+form.mode}>
    <div className="row lead"><div><h1>{player?'Edytuj plan':'Zaplanuj imprezę'}</h1>
      <p>{player?'Czas zmieni się po zatwierdzeniu. Piosenka dogra do końca.':'Wybierz muzykę i ustal, jak często zmieniać styl.'}</p></div>
      <div className="fade-controls flex">
      <label className="fade"><input type="checkbox" checked={form.fade} onChange={e=>change({fade:e.target.checked})}/>Wyciszaj sety przy zmianie</label>
      {form.fade&&<label className="fade-slider"><input aria-label="Czas przejścia w sekundach" type="range" min="1" max="8" value={form.fadeSeconds??3}
        onChange={e=>change({fadeSeconds:Number(e.target.value)})}/><output>{form.fadeSeconds??3} s</output></label>}
      </div>
    </div>
    <div className="cards">{form.styles.map((style,i)=><StyleCard key={revision+"-"+i} starts={i===sideAt(form,0)} choose={()=>change({startSide:i===1?1:0})} editing={!!player} style={style} index={i} change={item=>{
      if(b?.side===i&&form.styles[i].minutes!==item.minutes)setManual(undefined)
      const styles:Plan['styles']=[...form.styles];styles[i]=item;change({styles})
    }}/>)}</div>
    <section className="panel stack">
      <div className="row"><h2>Harmonogram</h2>
      <div className="switch">{(Object.keys(modes) as Plan['mode'][]).map(m=>
        <button key={m} disabled={!!player} aria-pressed={form.mode===m} onClick={()=>change(freshTimes({...form,mode:m},Date.now()))}>{modes[m]}</button>)}</div>
      </div>
      {b?<div className="row timing">
        <label>Najbliższa zmiana<input type="time" aria-label="Najbliższa zmiana" value={manual??clock(end)} onChange={e=>{setManual(e.target.value);error('')}}/></label>
        <small>{boundaryHint(now,end,!!player?.style.set)}</small>
      </div>:form.mode==='hybrid'&&<div className="row timing">
        <div className="switch"><button aria-pressed={!autoStart} onClick={()=>{change(freshTimes({...form,firstChange:undefined},Date.now()))}}>Start o godzinie</button>
        <button aria-pressed={autoStart} onClick={()=>{change({firstChange:clock(suggestedTime(Date.now(),form.styles[sideAt(form,0)].minutes))})}}>Graj od razu</button></div>
        {autoStart?<label>Pierwsza zmiana<input type="time" aria-label="Pierwsza zmiana" value={form.firstChange??''} onChange={e=>change({firstChange:e.target.value})}/></label>
          :<label>Start {timeField(0)}</label>}
      </div>}
      {form.mode==='fixed'&&!player?<div className="manual">{form.times.map((_,i)=>
        <label key={i} data-i={sideAt(form,i)}><span className="color">{form.styles[sideAt(form,i)].name}</span>{timeField(i)}</label>)}
        {!player&&<><button aria-label="Usuń godzinę" disabled={form.times.length<=2} onClick={()=>change({times:form.times.slice(0,-1)})}><Minus/></button>
        <button aria-label="Dodaj godzinę" disabled={form.times.length>=48} onClick={()=>{
          const [h,m]=form.times.at(-1)!.split(':').map(Number)
          change({times:[...form.times,clock(new Date().setHours(h,m+20,0,0))]})
        }}><Plus/></button></>}</div>:rows.length>0&&<Timeline rows={rows} plan={form} player={player}/>}
      {form.mode!=='blocks'&&!player&&!problem&&<small>{form.mode==='hybrid'&&autoStart?'Start od razu · '+boundaryHint(now,first(form,now).end,form.styles[sideAt(form,0)].set):next>now?'Start '+(new Date(next).toDateString()===new Date(now).toDateString()?'dzisiaj':'jutro')+' o '+clock(next):'Start od razu'}</small>}
    </section>
    <div className="row bottom">
      {err||problem?<p role="alert">{err||problem}</p>:<div className="hint"><Info/>{tip[form.mode]}</div>}
      <div className="flex">{close&&<button onClick={close}>Anuluj</button>}
      <button className="primary" onClick={submit}>{player?<><Check/>Wprowadź zmiany</>:<><Play fill="currentColor"/>Uruchom automat</>}</button></div>
    </div>
  </div></>
}

function boundaryHint(now:number,end:number,set:boolean){
  if(!Number.isFinite(end))return 'Sprawdź godzinę zmiany.'
  if(end<=now)return set?'Zmiana od razu':'Zmiana po tym utworze'
  return 'Zmiana '+(new Date(end).toDateString()===new Date(now).toDateString()?'dzisiaj':'jutro')+' o '+clock(end)+(set?'':' lub po końcu piosenki')
}

function ChangeTime({p,close}:{p:Player;close:()=>void}){
  const [index]=useState(p.block.index)
  const [time,setTime]=useState(()=>clock(p.block.end>p.now?p.block.end:suggestedTime(p.now)))
  const now=p.now
  const target=revisedEnd(p.queued??p.plan,p.block,now,time)
  const stale=index!==p.block.index||p.state==='switching'
  function apply(end:number){
    if(stale||!Number.isFinite(end))return
    if(end>now&&end<p.now){setTime(clock(suggestedTime(p.now)));return}
    p.apply(p.queued??p.plan,end)
    close()
  }
  return <Modal label="Zmień godzinę" close={close}>
    <div className="row"><h2>Najbliższa zmiana</h2><button aria-label="Zamknij" onClick={close}><X/></button></div>
    <p>{p.style.name} → {(p.queued??p.plan).styles[1-p.block.side].name}</p>
    <div className="flex change-time">
      <button aria-label="5 minut wcześniej" disabled={target<=suggestedTime(now)} onClick={()=>setTime(clock(Math.max(suggestedTime(now),Number.isFinite(target)?target-5*minute:0)))}>−5 min</button>
      <input type="time" aria-label="Najbliższa zmiana" value={time} onChange={e=>setTime(e.target.value)}/>
      <button aria-label="5 minut później" onClick={()=>setTime(clock((Number.isFinite(target)?target:now)+5*minute))}>+5 min</button>
    </div>
    <p role={stale||!Number.isFinite(target)?'alert':undefined}>{stale?'Styl już się zmienił. Otwórz okno ponownie.':Number.isFinite(target)?boundaryHint(now,target,p.style.set):'Wybierz przyszłą godzinę przed kolejnym punktem planu.'}</p>
    <div className="row"><button disabled={stale} onClick={()=>apply(now)}>{p.style.set?'Zmień teraz':'Po tym utworze'}</button>
      <button className="primary" disabled={stale||!Number.isFinite(target)} onClick={()=>apply(target)}>Wprowadź zmiany</button></div>
  </Modal>
}

function Deck({p,i}:{p:Player;i:number}){
  const style=p.plan.styles[i],deck=p.decks[i],media=style.spotify?p.spotify:deck.media
  const [editing,edit]=useState(false)
  const track=!style.link&&!style.spotify?style.tracks[deck.index]:undefined
  const info=track?p.sound.get(track.path):null
  const [selected,select]=useState<Media|null>(null)
  const adjusted=p.block.side===i?p.effective:style
  const original=track?adjusted.tempo?.bpms[keyFor(track)]||style.tempo?.bpms[keyFor(track)]||info?.bpm||0:0
  const result=track&&adjusted.tempo?.mode==='bpm'?matching(adjusted.tempo,track):undefined
  useEffect(()=>{if(selected!==deck.media)select(null)},[selected,deck.media])
  useEffect(()=>{
    if(!track||info===null||(info&&(original||info.bpm!==undefined)))return
    const controller=new AbortController()
    void prepareSound(track,p.sound,controller.signal,!original)
    return ()=>controller.abort()
  },[track,p,original,info])
  const current=media?.currentTime||0,total=media?.duration||info?.duration||0
  const active=p.block.side===i
  const close=()=>edit(false)
  return <section className="card deck" data-i={i} data-active={active}>
    <div className="flex"><div className="disc"/><div className="grow">
      <div className="tag">{active?'Aktywny styl':'W kolejce'}</div><h2 className="clip">{style.name}</h2>
      <p className="clip">{style.spotify?p.spotify?.title||'Spotify Desktop':style.link?labelOf(style.link):track?.name}</p></div>
      {track&&<button className="studio-speed" aria-label={'Tempo · '+style.name} onClick={()=>edit(true)}>
        <Gauge/>{tempoLabel(style)}</button>}
    </div>
    {editing&&track&&<Modal label={'Tempo · '+style.name} close={close}>
      <TempoPanel style={style} close={close} save={tempo=>{
        p.setTempo(i,tempo)
        if(!savePlan(p.queued??p.plan))p.notice='Nie udało się zapisać ustawień tempa.'
        close()
      }}/>
    </Modal>}
    {selected&&selected===deck.media&&track&&active&&<Modal label="Tempo utworu" close={()=>select(null)}>
      <TrackTempo p={p} media={selected} track={track} original={original} close={()=>select(null)}/>
    </Modal>}
    {info?<Waveform peaks={info.peaks} played={total?current/total:0} name={track!.name}/>:
      <progress aria-label="Pozycja nagrania" max={total||1} value={current}/>}
    <div className="row"><time>{duration(current)}</time>
      {track&&<small className="deck-readout">
        <span>Oryginał {original?original+' BPM':info===undefined?'…':'—'}
          {result&&result.scale!==1&&' · '+(result.automatic?'Auto ':'')+(result.scale===.5?'÷2':'×2')+' → '+round(result.source)}
          {result?.review?' · Sprawdź rytm':result?(active?' · Gra ':' · Cel ')+tempoLabel(adjusted,track):''}</span>
        {active&&deck.media&&<button className="track-speed" onClick={()=>select(deck.media)}><PenLine/>{deck.override?'Zmień tempo utworu':'Tylko ten utwór'}</button>}
        {p.normalize&&<span>{info?'Korekta '+(20*Math.log10(info.gain)).toFixed(1).replace('.',',')+' dB':'Bez korekty'}</span>}
      </small>}<time>{total?duration(total):'—'}</time></div>
    {!style.spotify&&(!style.link||provider(style.link.url)==='SoundCloud')&&
      <label className="level">Głośność<input aria-label={'Głośność · '+style.name} type="range" min={0} max={100} value={Math.round(deck.level*100)}
        onChange={e=>p.setLevel(i,Number(e.target.value)/100)}/><output>{Math.round(deck.level*100)}%</output></label>}
  </section>
}

function Live({p,stop}:{p:Player;stop:()=>void}){
  const [studio,view]=useState(false),[expanded,expand]=useState(()=>preferences().expanded)
  const [guide,showGuide]=useState(false)
  const [changing,changeTime]=useState(false)
  const [editing,edit]=useState(false),[confirm,ask]=useState(false)
  const b=p.block,i=b.side,style=p.style,audio=style.spotify?p.spotify:p.deck.media
  const nextPlan=p.queued??p.plan
  const rows=preview(nextPlan,b)
  const scheduled=p.state==='scheduled', paused=p.state==='paused',failed=p.state==='error'
  const remaining=audio&&audio.duration>0&&Number.isFinite(audio.duration)?(audio.duration-audio.currentTime)/p.rate:NaN
  const tempo=tempoLabel(p.effective,style.tracks[p.deck.index])
  const count=scheduled?(b.from-p.now)/1000:p.waiting?remaining:(b.end-p.now)/1000
  const title=scheduled?'Do startu':p.waiting?'Do końca utworu':Number.isFinite(b.end)?'Do zmiany':'Ostatni blok'
  const info=p.waiting?'Czekam na koniec utworu'+(Number.isFinite(remaining)?' · ok. '+clock(p.now+remaining*1000):''):
    style.set?'Pauza na granicy bloku':'Dokończ bieżący utwór'
  const switching=p.state==='switching'
  const status=p.loading?'Ładowanie seta':switching?'Wstrzymuję set':scheduled?'Oczekiwanie na start':failed?'Błąd odtwarzania':paused?'Pauza':'Automat aktywny'
  const nextStyle=nextPlan.styles[1-i]
  const percent=Number.isFinite(b.end)?Math.min(100,Math.max(0,(p.now-b.from)/(b.end-b.from)*100)):0
  const counter=<div className="counter"><small>{title}</small><strong className={count>=3600?'long':''}>{duration(count)}</strong><small>Plan {clock(scheduled?b.from:b.end)}</small></div>
  return <>
    {guide&&<Modal label="Instrukcja" close={()=>showGuide(false)}><Guide close={()=>showGuide(false)}/></Modal>}
    <Header status={status}>
      <AudienceButton screen={{side:i,style:style.name,next:rows.length>1?nextStyle.name:'',
        plan:scheduled?'Start '+clock(b.from):isFinite(b.end)?'Planowana zmiana '+clock(b.end):'',
        status:scheduled?'Pierwszy styl':paused||failed?'Przerwa':switching?'Zmiana stylu':p.loading?'Za chwilę':'Teraz gra',
        progress:percent||0,title,time:duration(count)}}/>
      {studio&&<button aria-label="Instrukcja" title="Instrukcja" onClick={()=>showGuide(true)}><BookOpen/><span>Instrukcja</span></button>}
      <div className="switch"><button aria-pressed={!studio} onClick={()=>view(false)}>Live</button><button aria-pressed={studio} onClick={()=>view(true)}>Studio</button></div><time>{clock(Date.now())}</time></Header>
    <div className={'stack '+(expanded?'expanded':'')}>
      {studio?<div className="studio"><div className="stack"><Deck p={p} i={0}/><Deck p={p} i={1}/></div>
        <div className="panel stack">{counter}<p>{info}</p><h2>Plan zmian</h2><Timeline rows={rows} plan={nextPlan} player={p}/></div></div>:<>
        <section className="hero" data-i={i}><Ribbon/><div className="grow">
          <div className="tag"><AudioLines/>{scheduled?'Pierwszy styl':failed?'Problem z odtwarzaniem':p.loading?'Ładowanie seta':paused?'Pauza':'Teraz gra'}</div>
          <h1 className="clip" title={style.name} style={{fontSize:style.name.length>9?'clamp(34px,4.6vw,65px)':undefined}}>{style.name}</h1>
          <div className="flex track">{style.link?.cover?<Cover link={style.link}/>:<ListMusic/>}<div className="grow"><b className="clip">{style.spotify?p.spotify?.title||'Spotify Desktop':style.link?labelOf(style.link):style.tracks[p.deck.index].name}</b>
          <small>{style.link?provider(style.link.url):style.spotify?'Spotify Desktop':(style.shuffle?'Losowo · ':'')+(style.set?'Set ':'Utwór ')+p.deck.order.position+' z '+style.tracks.length} · {duration(audio?.currentTime||0)} / {duration(audio?.duration??NaN)}{tempo!=='Tempo'&&' · '+tempo}</small></div></div>
        </div><div className="dial"><svg viewBox="0 0 220 220"><circle r="102" cx="110" cy="110" stroke="#282938"/><circle r="102" cx="110" cy="110" stroke="var(--accent)" strokeLinecap="round" pathLength={100} strokeDasharray={percent+' 100'}/></svg>{counter}</div></section>
        <section className="row upcoming" data-i={1-i}><div className="flex grow"><time>{clock(b.end)}</time><div className="grow"><div className="tag">Następnie</div><h2 className="clip">{rows.length>1?nextStyle.name:'Koniec planu · gramy dalej'}</h2></div></div><div className="hint"><Info/>{rows.length>1?info:'Do zatrzymania automatu'}</div></section>
        {expanded&&<section className="panel stack timeline"><div className="row"><h3>Oś czasu</h3><small>{b.from-b.planned>=1000?'Plan '+clock(b.planned)+' · start '+clock(b.from):'Planowane godziny'}</small></div>
        <Timeline rows={rows} plan={nextPlan} player={p}/></section>}
      </>}
      {studio&&p.bpmNotice&&!failed&&<div className="row notice" role="status">{p.bpmNotice}<button aria-label="Ukryj komunikat BPM" onClick={()=>p.bpmNotice=''}><X/></button></div>}
      {p.notice&&!failed&&<div className="row notice" role="status">{p.notice}<button aria-label="Ukryj komunikat" onClick={()=>p.notice=''}><X/></button></div>}
      {failed&&<p role="alert">{p.error}</p>}
      {p.connectionHint&&<small className="connection" role="status">{p.connectionHint}</small>}
      {p.loading&&!p.connectionHint&&<p>Jeśli odtwarzanie nie ruszy samo, kliknij ▶ w odtwarzaczu poniżej.</p>}
      <div className="flex transport">
        {!scheduled&&!switching&&<><button className="primary" onClick={()=>failed||paused?p.resume():p.pause()}>{paused||failed?<Play/>:<Pause/>}{failed?'Ponów':paused?'Wznów':'Pauza'}</button>
        {style.link&&failed&&positionOf(style.link.url,i)>0&&<button onClick={()=>{
          if(remember(style.link!.url,i,0))p.resume()
          else p.error='Nie udało się usunąć zapisanej pozycji.'
        }}>Od początku</button>}
        {style.link&&failed&&isFinite(b.end)&&<button onClick={()=>p.skipUnavailableSet()}>Pomiń set</button>}
        {!style.link&&!failed&&(!style.set||style.tracks.length>1)&&<button disabled={paused||p.waiting} title="Poprzedni utwór" aria-label="Poprzedni utwór" onClick={()=>p.previous()}><SkipBack/></button>}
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

function Header({children,status}:{children:ReactNode;status:string}){
  return <header><div className="signature"><img src={logo} alt="AutoDJ Shift"/><small>by <b>@pawelzoukgoat</b></small></div><span className="status"><i className="dot"/>{status}</span>
    <div className="flex">{children}</div></header>
}
function App(){
  const [plan,setPlan]=useState(readPlan)
  const [session,recover]=useState(interrupted)
  const [restoring,restore]=useState(false)
  const [status,checking]=useState('')
  const abort=useRef<AbortController|null>(null)
  function discard(){clearSession();recover(null);restore(false);warn('')}
  const [player,setPlayer]=useState<Player|null>(null)
  const [warning,warn]=useState('')
  const updates=useUpdates(!player&&!status)
  const [,redraw]=useState(0)
  const starting=useRef(false)
  useEffect(()=>{
    if(!player)return
    const id=setInterval(()=>{player.tick();redraw(v=>v+1)},150)
    const smooth=player.songFade?setInterval(()=>player.smoothSong(),40):undefined
    const release=protect(player)
    return ()=>{clearInterval(id);clearInterval(smooth);release()}
  },[player])
  async function start(next:Plan,_end?:number,replay:Session|null=restoring?session:null){
    if(starting.current)return
    if(replay&&!sameQueue(replay.plan,next)){
      warn('Wskaż te same nagrania na obu kartach lub wybierz „Zacznij od początku”.')
      return
    }
    starting.current=true
    const controller=new AbortController()
    abort.current=controller
    checking('Sprawdzam źródła…')
    warn('')
    let armed=false
    try{
      await partyLock(true)
      if(controller.signal.aborted)return
      const ready=structuredClone(next)
      const pref=preferences()
      const fallback=pref.fallback===true
      const sound:SoundCache=new Map()
      const normalize=pref.normalize===true
      const missing:string[]=[]
      const notice=await inspect(ready,controller.signal,checking,fallback,sound,normalize,msg=>missing.push(msg))
      if(controller.signal.aborted)return
      if(!replay&&staleTime(ready,Date.now()))throw Error('Podczas sprawdzania minęła wybrana godzina. Ustaw nową godzinę.')
      const p=new Player(ready,createMedia,()=>redraw(v=>v+1),Date.now,spotify,(link,side)=>new WidgetMedia(link,side))
      p.fallback=fallback
      p.sound=sound
      p.normalize=normalize
      p.songFade=pref.songFade??0
      p.notice=notice
      p.bpmNotice=missing.join(' ')
      if(replay){
        if(replay.queued&&!validate(replay.queued))p.queued=replay.queued
        p.restore(replay.state)
      }
      releaseUnused(ready)
      if(!savePlan(p.queued??ready))warn('Nie udało się zapisać ustawień na tym urządzeniu.')
      recover(null);restore(false);setPlayer(p);armed=true;p.tick()
    }catch(e){
      if(!controller.signal.aborted){
        const msg=e instanceof Error?e.message:String(e)
        recordIssue(msg);warn(msg)
      }
    }finally{
      if(!armed)await partyLock(false).catch(()=>{})
      starting.current=false;checking('')
    }
  }
  function resumeSession(){
    if(!session)return
    if(validate(session.plan)){
      setPlan(session.plan);restore(true)
    }else void start(session.plan,undefined,session)
  }
  return <main>
    {player?<Live p={player} stop={async()=>{await player.stop();await partyLock(false).catch(()=>warn('Uruchom aplikację ponownie przed aktualizacją.'));clearSession();const final=player.queued??player.plan;releaseUnused(final);setPlan(final);setPlayer(null)}}/>:
      <>
      {session&&<section className="panel stack recovery">
        <h3>Przerwana impreza · {session.plan.styles[session.state.block.side].name}</h3>
        <small>{new Date(session.time).toLocaleString('pl-PL')} · {restoring?'Wskaż ponownie te same pliki i kliknij „Uruchom automat”.':'Możesz wrócić do planu i pozycji lokalnych nagrań. Dla seta program spróbuje przywrócić pozycję. Spotify skorzysta z bieżącej sesji.'}</small>
        <div className="row"><button onClick={discard}>{restoring?'Zacznij od początku':'Odrzuć zapis'}</button>
          {!restoring&&<button className="primary" onClick={resumeSession}>Odzyskaj sesję</button>}</div>
      </section>}
      <Setup key={String(restoring)} updates={updates} initial={plan} accept={start}/>
      {status&&<Modal label="Kontrola przed startem" close={()=>abort.current?.abort()}>
        <div className="stack"><h3>Kontrola przed startem</h3><span role="status">{status}</span>
        <button onClick={()=>abort.current?.abort()}>Anuluj start</button></div>
      </Modal>}
      {!desktop&&<p className="foot">Wersja przeglądarkowa · Po ponownym otwarciu wczytaj zapisany folder lub wybierz pliki.</p>}</>}
    {warning&&<p className="warning" role="alert">{warning}</p>}
  </main>
}
const fav=document.createElement("link")
fav.rel="icon"
fav.href=favicon
document.head.append(fav)
createRoot(document.getElementById('root')!).render(audienceId?<Audience id={audienceId}/>:<App/>)
