import { type IconNode, Sun, CloudRain, Moon, Box, Scan, Minus, Plus, Mouse, Orbit, Maximize, Minimize, VolumeX, Volume2, ChevronDown, ChevronUp, SkipBack, SkipForward, Play, Pause, RotateCcw, X, Check, Info, UsersRound, EyeOff, MousePointer2, Ruler } from 'lucide'

function svg(content:string){
  return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+content+'</svg>'
}
function icon(node:IconNode) {
  return svg(node.map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join(''))
}
const path=(d:string)=>svg('<path d="'+d+'"/>')
export const icons={
  moods:[Sun,CloudRain,Moon,Box].map(icon),
  tabs:[
    path('M2 5q10 3 20 0v14q-10-3-20 0zm0 10 5-4 4 3 4-5 7 6m-16-6h.3'),
    path('M2 21h20M4 21V10h1V7h1V5h2v2h1v3h1v11m4 0V10h1V7h1V5h2v2h1v3h1v11M7 5V2m10 3V2m-7 11h4m-4 3h4'),
    path('M7 21h10M10 21l1-10h2l1 10M12 6V1M9 6h6l2 2-2 3H9L7 8zm-1 2h8'),
    path('M5 21h14M7 21V10l4-3 5-2v16m0-16V1m-9 9 9 11m-9-2 9-14')
  ],
  plus:icon(Plus),minus:icon(Minus),focus:icon(Scan),full:icon(Maximize),exit:icon(Minimize),
  sound:icon(Volume2),mute:icon(VolumeX),down:icon(ChevronDown),up:icon(ChevronUp),
  prev:icon(SkipBack),next:icon(SkipForward),play:icon(Play),pause:icon(Pause),
  replay:icon(RotateCcw),info:icon(Info),close:icon(X),check:icon(Check),
  mouse:icon(Mouse),orbit:icon(Orbit),hide:icon(EyeOff),drag:icon(MousePointer2),
  stats:[icon(Ruler),path('M3 21h10M6 21V7h4v14M3 7h18L8 2 3 7zm3 0 4 4-4 4 4 4M18 7v7m-2 0v1a2 2 0 104 0v-1h-4Z'),icon(UsersRound)],
}
