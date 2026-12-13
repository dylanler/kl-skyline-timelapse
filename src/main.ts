import {world} from './world'
import {advance, chapter, date, milestones, progress, ranges, views} from './history'
import {clamp,lerp} from './geometry'
import {get,layout,moods,speeds} from './interface'
import {icons} from './icons'
import {Soundscape} from './audio'

layout()
let id=0,year=2024.03,playing=false,intro=true,auto=false,speed=1,mood=0,hidden=false
const sound=new Soundscape()
const canvas=get<HTMLCanvasElement>('view')
const app=world(canvas,()=>orbit(false))
const slider=get<HTMLInputElement>('scrub')
const about=get<HTMLDialogElement>('details')
const main=get('interface')
const play=get('play')
const output=get('hoverDate')
let lastYear=-1,lastTitle='',lastMode=-1
let ticks:HTMLElement[]=[]
let labels:HTMLElement[]=[]
let activeTick=-1

function label(node:HTMLElement,s:string){
  node.title=s
  node.setAttribute('aria-label',s)
}
function press(btn:string,state:boolean) {get(btn).setAttribute('aria-pressed',String(state))}
function orbit(on:boolean){
  auto=on;press('orbit',auto)
}

function drawScale(){
  const [start,end]=ranges[id]
  slider.min=String(start);slider.max=String(end)
  get('ticks').replaceChildren()
  get('years').replaceChildren()
  const selected=[
    [1991,1995,2000,2005,2010,2015,2020,2026],
    [1993,1994,1995,1996,1997,1998],
    [1991,1992,1993,1994,1995,1996],
    [2014,2016,2018,2020,2022,2024]
  ][id]
  const small=innerWidth<660
  const years=small&&id===0?[1991,2000,2010,2020,2026]:selected
  const divs=id===0?(small?2:4):small?6:12
  const percent=(y:number)=>100*(y-start)/(end-start)+'%'
  labels=years.map(y=>{
    const node=document.createElement('span')
    node.textContent=String(y)
    node.style.left=percent(y===years.at(-1)?end:y)
    get('years').append(node)
    return node
  })
  ticks=[]
  const N=Math.round((end-start)*divs)
  for(let k=0;k<=N;k++){
    const value=start+k/divs, el=document.createElement('span')
    const finalLabel=id===2&&value===1996
    el.style.left=percent(k===N?end:value)
    if(k===N||years.includes(value)&&!finalLabel)el.className='large annual'
    else if(k%divs===0)el.className='annual'
    get('ticks').append(el)
    ticks.push(el)
  }
  activeTick=-1
  lastYear=-1
}
function statsText(k:number,s:string){
  const node=get('stat'+k)
  if(node.dataset.value!==s){node.dataset.value=s;node.innerHTML=s}
}
function show(){
  const states=views.map((_,k)=>progress(year,k))
  if(lastYear===year&&id===lastMode)return states
  const [start,end]=ranges[id]
  const f=clamp((year-start)/(end-start))
  const fraction=Math.floor(f*(ticks.length-1)+.0001)
  if(fraction!==activeTick){
    ticks.forEach((node,k)=>node.classList.toggle('passed',k<=fraction))
    activeTick=fraction
  }
  get('ruler').style.setProperty('--now',100*f+'%')
  slider.value=String(year)
  slider.setAttribute('aria-valuetext',date(year))
  if(Math.floor(lastYear)!==Math.floor(year)||id!==lastMode){
    get('year').textContent=String(Math.floor(year))
    for(const el of labels) el.classList.toggle('current',el.textContent===String(Math.floor(year)))
  }
  const [when,,title,desc]=chapter(id,year)
  if(title!==lastTitle){
    if(playing&&lastTitle)sound.chime()
    get('date').textContent=date(when,true)
    get('title').textContent=title;get('desc').textContent=desc
    lastTitle=title
  }
  const scope=id?[states[id]]:states
  const height=Math.max(...scope.map(s=>s.height))
  const cranes=scope.reduce((v,s)=>v+s.cranes,0)
  statsText(0,Number(height.toFixed(1))+'<span>m</span>')
  statsText(1,String(cranes))
  statsText(2,scope.reduce((v,s)=>v+s.workers,0).toLocaleString('en-US'))
  get('key0').textContent=id?'Height':'Peak height'
  get<HTMLButtonElement>('prev').disabled=year<=start
  get<HTMLButtonElement>('next').disabled=year>=end
  sound.construction=cranes>0&&playing
  lastMode=id;lastYear=year
  return states
}
function playback(on:boolean){
  if(on&&(intro||year>=ranges[id][1]-.00001)){
    year=ranges[id][0];intro=false
    app.move(id)
  }
  playing=on
  sound.construction=false
  const replay=!on&&year>=ranges[id][1]
  label(play,on?'Pause timelapse':replay?'Replay timelapse':'Play timelapse')
  play.className='circle '+(on?'pause':replay?'replay':'play')
  play.innerHTML=on?icons.pause:replay?icons.replay:icons.play
  lastYear=-1
  show()
}
function seek(t:number){
  year=t;intro=false;playback(false)
}
function choose(k:number){
  if(k===id){app.move(id);return}
  const [start,end]=ranges[k]
  id=k
  views.forEach((_,idx)=>press('view'+idx,id===idx))
  const hasBuild=year>=start&&year<end
  if(!hasBuild)year=playing?start:end
  if(!k&&!playing&&year===ranges[3][1])intro=true
  else intro=false
  app.move(id)
  drawScale()
  if(playing)intro=false
  playback(playing)
}
function jump(direction:number){
  const times=milestones[id].map(m=>m[0])
  if(direction>0)seek(times.find(t=>t>year+.002)??ranges[id][1])
  else seek(times.reverse().find(t=>t<year-.002)??ranges[id][0])
  sound.chime()
}

const menus=['speed','mood']
function menu(which=''){
  for(const k of menus){
    const node=get(k+'List')
    const open=which===k&&node.hidden
    get(k).setAttribute('aria-expanded',String(open))
    node.hidden=!open
  }
}
function setMood(k:number){
  mood=k
  sound.weather(mood)
  get('mood').innerHTML=icons.moods[k]+'<span>'+moods[k]+'</span>'+icons.down
  label(get('mood'),'Lighting · '+moods[k])
  moods.forEach((_,n)=>press('mood'+n,n===k))
  menu()
}
function setSpeed(k:number){
  speed=speeds[k]
  get('speed').innerHTML=speed+'× '+icons.up
  speeds.forEach((_,n)=>press('speed'+n,n===k))
  menu()
}
function hideUI(){
  hidden=!hidden
  menu()
  main.inert=hidden
  main.classList.toggle('off',hidden)
}
let down=[0,0]
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
canvas.addEventListener('pointerup',e=>{
  if(hidden&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6)hideUI()
})
window.addEventListener('pointerdown',e=>{
  if(!(e.target as Element).closest('.dropdown'))menu()
})
views.forEach((_,k)=>get('view'+k).onclick=()=>choose(k))
moods.forEach((_,k)=>get('mood'+k).onclick=()=>setMood(k))
speeds.forEach((_,k)=>get('speed'+k).onclick=()=>setSpeed(k))
menus.forEach(k=>get(k).onclick=()=>menu(k))
play.onclick=()=>playback(!playing)
get('prev').onclick=()=>jump(-1)
get('next').onclick=()=>jump(1)
get('orbit').onclick=()=>orbit(!auto)
get('reset').onclick=()=>{app.move(id);orbit(false)}
get('plus').onclick=()=>app.zoom(.89)
get('minus').onclick=()=>app.zoom(1/.89)
get('audio').onclick=()=>{
  const on=sound.toggle()
  get('audio').innerHTML=on?icons.sound:icons.mute
  label(get('audio'),on?'Mute sound':'Enable sound')
  press('audio',on)
}
get('hide').onclick=hideUI
get('about').onclick=()=>{if(playing)playback(false);about.showModal()}
get('close').onclick=()=>about.close()
about.onclick=e=>{if(e.target===about&&!about.matches(':hover'))about.close()}
function fullscreenStatus(){
  const full=!!document.fullscreenElement
  get('full').innerHTML=full?icons.exit:icons.full
  label(get('full'),full?'Exit fullscreen':'Enter fullscreen')
}
get('full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else {
    try{await document.documentElement.requestFullscreen()}
    catch{hideUI()}
  }
}
document.addEventListener('fullscreenchange',fullscreenStatus)
slider.oninput=()=>seek(+slider.value)
slider.onpointermove=slider.onpointerdown=e=>{
  const rect=slider.getBoundingClientRect()
  const f=clamp((e.clientX-rect.left)/rect.width)
  output.hidden=false
  output.textContent=date(lerp(ranges[id][0],ranges[id][1],f),true)
  output.style.left=100*f+'%'
}
slider.onpointerleave=slider.onpointerup=()=>{output.hidden=true}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||about.open)return
  if(e.key==='Escape'){if(hidden)hideUI();else menu()}
  if(e.key.toLowerCase()==='h')hideUI()
  if(e.key===' '){
    if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&e.target!==play)return
    e.preventDefault()
    if(!e.repeat)playback(!playing)
  }
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault()
    jump(e.key==='ArrowRight'?1:-1)
  }
})
window.addEventListener('resize',()=>{drawScale();show()})
drawScale()
setMood(0);setSpeed(2)
playback(false)
let last=performance.now(),time=0
function tick(now:number){
  const dt=Math.min(.19,Math.max(0,(now-last)/1000))
  time+=dt;last=now
  if(playing){
    year=advance(id,year,dt*speed)
    if(year>=ranges[id][1])playback(false)
  }
  app.update(show(),year,mood,auto,time,dt)
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
