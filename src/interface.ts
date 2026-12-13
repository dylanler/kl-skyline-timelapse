import { icons as i } from './icons'
import { views } from './history'
import '@fontsource/barlow-condensed/latin-600.css'
import './style.css'

export const moods=['Golden Hour KL','Monsoon Twilight','Midnight Spire Glow','Blueprint Wireframe X-Ray']
export const speeds=[.25,.5,1,2,4]
export const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T
const button=(id:string,label:string,icon:string,cls='circle glass')=>
  '<button type="button" id="'+id+'" class="'+cls+'" title="'+label+'" aria-label="'+label+'">'+icon+'</button>'

export function layout(){
  get('interface').innerHTML=`
  <header>
    <h1>
      <img alt="" src="/mark.svg"/>
      <span>Rise of Kuala Lumpur<small>1993 <em></em> 2024</small></span>
    </h1>
    <nav class="glass" aria-label="Landmark">
      ${views.map((name,id)=>'<button id="view'+id+'" aria-label="'+name+'" aria-pressed="'+(id===0)+'">'+i.tabs[id]+'<span>'+(id===1?'Petronas':name)+'</span></button>').join('')}
    </nav>
    <section class="utilities" aria-label="Scene settings">
      <div class="dropdown">
        <button id="mood" aria-label="Lighting and mood" aria-expanded="false" aria-controls="moodList" class="glass"></button>
        <div id="moodList" class="options glass" hidden>
          ${moods.map((name,id)=>'<button id="mood'+id+'">'+i.moods[id]+name+i.check+'</button>').join('')}
        </div>
      </div>
      ${button('audio','Enable sound',i.mute)}
      ${button('full','Enter fullscreen',i.full)}
    </section>
  </header>
  <aside aria-label="Camera controls">
    <div class="glass zoom">
      ${button('plus','Zoom in',i.plus,'')}
      ${button('minus','Zoom out',i.minus,'')}
    </div>
    ${button('reset','Reset camera',i.focus)}
  </aside>
  <div id="dock">
    <section class="readout" aria-label="Construction progress">
      <div id="year">2024</div>
      <div id="milestone">
        <div class="tag"><b></b>Milestone <span></span> <time id="date"></time></div>
        <h2 id="title"></h2>
        <p id="desc"></p>
      </div>
      <div id="stats" title="Simulated construction figures">
        ${['Peak height','Cranes','Workers'].map((stat,id)=>'<div class="stat">'+i.stats[id]+'<div><strong id="stat'+id+'"></strong><small id="key'+id+'">'+stat+'</small></div></div>').join('')}
      </div>
    </section>
    <section class="transport" aria-label="Time controls">
      <div class="playback">
        ${button('prev','Previous milestone',i.prev,'jump')}
        ${button('play','Play timelapse',i.play,'circle')}
        ${button('next','Next milestone',i.next,'jump')}
      </div>
      <div class="dropdown speed">
        <button id="speed" aria-label="Playback speed" aria-expanded="false" aria-controls="speedList">1× ${i.up}</button>
        <div id="speedList" hidden class="options glass">
          ${speeds.map((s,id)=>'<button id="speed'+id+'">'+s+'×'+i.check+'</button>').join('')}
        </div>
      </div>
      <div id="ruler">
        <div id="ticks"></div>
        <div class="track"><div class="elapsed"></div></div>
        <div id="handle"></div>
        <div id="years"></div>
        <input type="range" id="scrub" aria-label="Construction timeline" min="1991" max="2026" value="2024" step=".001" />
        <output id="hoverDate" for="scrub" hidden></output>
      </div>
    </section>
    <footer>
      <div class="help">
        <span>${i.mouse} Drag to orbit</span>
        <span>${i.drag} Scroll to zoom</span>
      </div>
      <button id="orbit" aria-pressed="false">${i.orbit} Auto-orbit <span class="switch"></span></button>
      <div class="end">
        <button id="hide"><kbd>H</kbd>${i.hide} Hide UI</button>
        <button id="about">${i.info} <span>About</span></button>
      </div>
    </footer>
  </div>
  <dialog id="details" aria-labelledby="aboutTitle">
    ${button('close','Close',i.close)}
    <div class="tag"><b></b> 1993 — 2024</div>
    <h2 id="aboutTitle">Rise of Kuala Lumpur</h2>
    <p>Watch three landmarks reshape the skyline. Panorama spans 1991–2026, from the first works on Bukit Nanas to the city after Merdeka 118 opened.</p>
    <h3>Explore the build</h3>
    <p>Choose a landmark to follow its construction up close. Drag the timeline or jump between milestones. The timelapse slows for the skybridge lift and speeds through quieter years.</p>
    <div class="keys"><kbd>Space</kbd> Play or pause <kbd>←</kbd> <kbd>→</kbd> Milestones <kbd>H</kbd> Hide UI</div>
    <p>Drag to orbit, pinch or scroll to zoom, and right-drag or use two fingers to pan. Reset the camera to follow the build again. Tap the scene to bring back hidden controls.</p>
    <h3>About the reconstruction</h3>
    <p>Landmark heights are in metres. The surroundings, relative site positions, construction stages, crane counts and workforce are illustrative. Peak height tracks the highest structure at the selected time.</p>
    <p class="credit">Sky adapted from <a href="https://polyhaven.com/a/kloppenheim_06_puresky" target="_blank" rel="noopener">Kloppenheim 06</a> by Greg Zaal and Jarod Guest, Poly Haven.</p>
  </dialog>`
}
