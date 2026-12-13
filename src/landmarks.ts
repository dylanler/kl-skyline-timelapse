import * as T from 'three'
import {Batch, circle, scaled, tau, phase, lerp, XZ, XYZ} from './geometry'
import {archMat, light, wireOverlay} from './light'
import {beacon,crane,group,site,skeleton,stageMesh} from './construction'
import {sites,Stage,exchangeSite} from './history'

const steel=0xe1ebf4, dark=0x505e71, warm=0xffcd80, silver=0xc5cdde

// Two interlocked squares, with convex circular infills between the eight points.
function star(r:number){
  const p:XZ[]=[]
  for(let j=0;j<8;j++){
    const a=j*tau/8
    for(const [step,rad] of [[0,1],[.04,.977],[.22,.824],[.30,.873],[.4,.907],[.5,.917],[.6,.907],[.7,.873],[.78,.824],[.96,.977]]){
      p.push([Math.cos(a+step*tau/8)*r*rad,Math.sin(a+step*tau/8)*r*rad])
    }
  }
  return p
}
const levels=[0,22,42,60,72,80,85,88]
const radii=[36,33.6,30.7,27,23,19,15.5]
const radius=(i:number)=>radii[levels.filter(l=>l<=Math.min(i,87)).length-1]
function twin(parent:T.Group,side:number){
  const g=group(parent,side*54)
  const frame=skeleton(g,88,4.1,i=>star(radius(i)).filter((_,j)=>j%5===0),false)
  const siteUpdate=site(g,52,1993.25,1993.59,1994.23)
  const b=new Batch()
  b.seed=side*3.8
  for(let k=0;k<levels.length-1;k++){
    const r=radii[k],y=levels[k]*4.1,t=levels[k+1]*4.1,p=star(r)
    b.walls(p,p,y,t,steel,2)
    b.lid(p,t,steel,3)
    b.slab(scaled(p,1.035),t-2.5,2,steel,3)
    b.slab(scaled(p,1.026),t-4.1,.64,warm,6)
    for(let j=levels[k]+1;j<levels[k+1];j++){
      const rim=scaled(p,1.018)
      b.walls(rim,rim,j*4.1-.32,j*4.1+.38,steel,3)
    }
    // Stainless posts at the star points and at each curtain wall reveal.
    for(let j=0;j<p.length;j++){
      const [x,z]=p[j]
      if([0,2,8].includes(j%10)){
        const f=j%10===0?.62:.36
        b.drum(x,z,y,t,f,f,steel,3,6)
      }
    }
  }
  // The lower, cylindrical annex steps back into the main shaft.
  for(let j=0;j<3;j++){
    const y=[0,90.2,164][j],t=[90.2,164,192.7][j]
    const x=side*(32.2-j*3.1),z=6,r=14.1-j*1.9
    b.drum(x,z,y,t,r,r,steel,2,40)
    b.drum(x,z,t-3.2,t-1.7,r+.4,r+.4,silver,3,40)
    b.drum(x,z,t,t+3.1,r,r-1,dark,3)
    for(const [xx,zz] of circle(r,12,x,z))b.box(xx,y,zz,.69,t-y,.69,steel,3)
  }
  // Reflecting fins and recessed service floors on the stainless shell.
  for(let j=0;j<8;j++){
    const a=(j+.5)*tau/8
    for(let k=0;k<levels.length-1;k++){
      const y=levels[k]*4.1,t=levels[k+1]*4.1,r=radii[k]*.92
      const u=Math.cos(a)*r,v=Math.sin(a)*r
      b.rod([u,y,v],[u,t,v],.54,silver,3,8)
      if(k>2)b.rod([u*1.02,y,v*1.02],[u*1.02,t,v*1.02],.23,0xe3f8ff,6)
    }
  }
  const glass=stageMesh(b,g)
  const crown=new Batch()
  for(let j=0;j<11;j++){
    const y=360.8+3.3*j,r=14-j*.8
    crown.drum(0,0,y,y+3.3,r,r-.87,j%2===0?silver:dark,3)
    crown.drum(0,0,y+.3,y+1.43,r+.83,r+.83,steel,3)
    crown.drum(0,0,y,y+.42,r+.92,r+.92,0xffebbc,6)
  }
  crown.drum(0,0,397,415,6,3.2,silver,3)
  for(let j=0;j<8;j++){
    const r=7.7-j*.52
    crown.drum(0,0,397+j*2.35,398.3+j*2.35,r,r,steel,3)
  }
  crown.drum(0,0,414,424,3.8,1.6,steel,3)
  crown.drum(0,0,424,451.9,1.42,.42,steel,3,48)
  for(let j=0;j<9;j++)crown.drum(0,0,417+2.1*j,418+2.1*j,2.44-j*.11,2.44-j*.11,warm,6,36)
  const pinnacle=stageMesh(crown,g)
  const flash=beacon(g,[0,451.9,0])
  const arm=crane(g,side*8,-5,side<0?3.48:-.35),arm2=crane(g,-side*12,12,side>0?1.65:1.1)
  return (s:Stage,y:number,t:number)=>{
    frame(s)
    siteUpdate(y)
    glass(4.1*s.glass,s.finish)
    pinnacle(s.height>360.8?s.height:0,s.finish)
    flash(s.height>=451.89,t)
    arm(s.cranes>0,Math.min(372,s.height),t)
    arm2(s.cranes===4,Math.min(344,s.floors*4.1),t+4)
  }
}

function petronas(parent:T.Group){
  const a=twin(parent,-1),b=twin(parent,1)
  const deck=new Batch(),legs=new Batch(),ropes=new Batch()
  deck.box(0,-4.6,0,65,9.2,7.9,0x475971)
  for(const y of [-5,-.7,3.8,5.2])deck.box(0,y,0,68,1,9.1,steel,3)
  for(let j=-30;j<=30;j+=2){
    for(const z of [-4.1,4.1]){
      deck.box(j,-4.4,z,.38,9,.48,silver,3)
      deck.box(j,-2.9,z,1.48,1.2,.21,j%6===0?warm:0xc3d5df,6)
      deck.box(j,1,z,1.48,1.7,.21,j%4===0?0x9abecc:warm,6)
    }
  }
  for(const z of [-3.3,3.3])for(const s of [-1,1]){
    legs.rod([s*32,118.9,z],[s*4,165,z],1.49,steel,3,10)
    legs.rod([s*13,149,z],[s*13,165,z],.66,silver,3)
    legs.rod([s*21,136,z],[s*21,165,z],.66,silver,3)
    ropes.box(s*23,0,z,.32,1,.32,0x413328)
  }
  for(const z of [-4.62,4.62]){
    for(const y of [-4.88,4.7])deck.rod([-29,y,z],[29,y,z],.38,0xffdea5,6,8)
    for(let j=-26;j<26;j+=4){
      deck.rod([j,-4.5,z],[j+4,4,z],.18,steel,3)
      deck.rod([j+4,-4.5,z],[j,4,z],.18,steel,3)
    }
  }
  const bridge=deck.mesh(archMat,parent),supports=legs.mesh(archMat,parent),cables=ropes.mesh(archMat,parent)
  const plaza=new Batch()
  for(let i=0;i<4;i++){
    plaza.box(0,i*6,-33,177-i*5,6,80-i*3,silver,2)
    plaza.box(0,i*6+5.4,-33,182-i*5,.8,85-i*3,steel,3)
  }
  // Curved concert hall lobby, skylight ribs and stepped gallery terraces.
  const lobby=(r:number):XZ[]=>circle(r,48,0,13,.36)
  for(let i=0;i<4;i++){
    const y=i*5.46,p=lobby(56-i*1.87)
    plaza.walls(p,p,y,y+5.46,0x7cc7ca,11)
    plaza.slab(scaled(p,1.029),y+4.7,.77,steel,3)
    plaza.walls(scaled(p,1.031),scaled(p,1.031),y+4.39,y+4.72,warm,6)
  }
  for(let i=-7;i<=7;i++){
    const x=i*3.35
    plaza.rod([x,21,30],[x*.73,30,12],.33,steel,3,6)
    plaza.rod([x*.73,30,12],[x*.7,22,-8],.33,steel,3,6)
  }
  plaza.box(0,21.1,30,52,6.1,1.43,0x264143)
  plaza.box(0,27.2,30,53,.4,2,steel,3)
  for(const sign of [-1,1]){
    plaza.rod([sign*18,0,31],[sign*22,21,29],1.31,steel,3,8)
    plaza.rod([sign*18,0,31],[sign*7,21,29],.66,warm,6,8)
  }
  const base=plaza.mesh(archMat,parent)
  return (s:Stage,y:number,t:number)=>{
    a(s,y,t); b(s,y,t)
    const f=phase(y,1995.584,1995.652)
    bridge.visible=y>1995.5
    bridge.position.y=lerp(9,170,f*f*(3-2*f))
    supports.visible=y>1995.64
    supports.position.y=170*(1-phase(y,1995.64,1995.695))
    supports.scale.y=phase(y,1995.64,1995.695)
    cables.position.y=bridge.position.y
    cables.scale.y=188-bridge.position.y
    cables.visible=y>1995.55&&y<1995.675
    base.visible=y>1995.71
    base.scale.y=phase(y,1995.71,1997.9)
  }
}

function menara(parent:T.Group){
  const base=site(parent,53,1991.75,1992.5,1994.335)
  const b=new Batch()
  b.drum(0,0,0,16,38,26,0xd4c7b4,7,48)
  b.drum(0,0,10,15,35,35,steel,3,48)
  b.drum(0,0,15,32,19,11.6,0xeee9da,7,72)
  b.drum(0,0,32,239,11.6,7.1,0xf1eee1,7,80)
  b.drum(0,0,239,253,7.1,14.6,0xe1dbcb,7,80)
  // Fins fan out from the tapering concrete shaft into the inverted cone.
  for(let j=0;j<24;j++){
    const a=j*tau/24
    const p=(r:number,y:number,f=0):XYZ=>[r*Math.cos(a+f),y,r*Math.sin(a+f)]
    b.rod(p(11.6,32),p(7.1,239),.28,0xffefdc,7)
    b.rod(p(7.1,234),p(14.6,250),.42,0xd8e5ee,3)
    b.rod(p(14.6,250),p(29.6,271),.63,steel,3)
    b.rod(p(14.6,250),p(29.6,271,tau/24),.29,warm,6)
    b.rod(p(14.6,250),p(29.6,271,-tau/24),.29,warm,6)
  }
  for(let i=0;i<6;i++){
    const r=14+2.5*i,y=250+3.5*i
    b.drum(0,0,y,y+3.5,r,r+2.5,0xd1b792,3,64)
    b.drum(0,0,y+2.4,y+3.25,r+2.7,r+2.9,i%2?warm:silver,i%2?6:3,64)
  }
  // Separate recessed viewing galleries with projecting eaves, balcony
  // lights and the smaller upper communications decks.
  for(const [y,t,r,s,col,mat] of [
    [271,273,30,32,steel,3],[273,274,32.4,32.4,warm,6],[274,280,30,31,dark,2],
    [280,282,32.8,32.8,steel,3],[282,283,33,33,warm,6],[283,289,31,30,dark,2],
    [289,290.6,32,32,steel,3],[290.6,292,32,32,warm,6],[292,295,30,29,dark,2],
    [295,296.8,31,31,steel,3],[296.8,302,30,23,silver,3],[302,307,22,21,dark,2],
    [307,309,23,23,steel,3],[309,310,23,23,warm,6],[310,315,21,11,silver,3],
    [315,326,11,7,steel,3],[326,336.5,8,5,steel,3],
    [336.5,382,3.2,2.1,steel,3],[382,421,1.9,.67,steel,3]
  ])b.drum(0,0,y,t,r,s,col,mat,72)
  for(const [x,z] of circle(31,48))b.rod([x,274,z],[x,290,z],.34,steel,3)
  for(let i=0;i<8;i++){
    const r=3.8-i*.35,y=336.5+i*10.9
    b.drum(0,0,y,y+4.2,r,r-.12,0xf83721,5,48)
  }
  for(const [j,[x,z]] of circle(31.71,36).entries()){
    b.rod([x,291,z],[x*.94,298,z*.94],.29,silver,3)
    b.rod([x*.94,298,z*.94],[x*.67,304,z*.67],.26,j%3?steel:warm,j%3?3:6)
  }
  for(let j=0;j<16;j++){
    const [x,z]=circle(11,16)[j]
    b.rod([x,32,z],[x*.61,235,z*.61],.26,0xffc877,6)
  }
  const grow=stageMesh(b,parent),flash=beacon(parent,[0,421,0],.02)
  const arm=crane(parent,-10,0,3.2)
  return (s:Stage,y:number,t:number)=>{
    base(y)
    grow(s.height,s.finish)
    flash(s.height>420,t)
    arm(s.cranes===1,Math.min(315,s.height),t)
  }
}

// Vary each corner of the irregular octagon separately to form the diamond folds.
const cuts=[0,91,184,279,368,447,490,518.02]
function crossSection(i:number):XZ[]{
  const r=[52,54,51,50,49,45,40,28][i]
  const p:XZ[]=[[-.92,-.46],[-.24,-.88],[.63,-.82],[1,-.26],[.95,.52],[.38,.95],[-.42,.88],[-.96,.49]]
  return p.map(([x,z],j)=>{
    const f=(i+j)%2?.95:1.06
    return [x*r*f+[0,1,-2,2,0,2,5,18][i],z*r*f]
  })
}
function merdeka(parent:T.Group){
  const base=site(parent,86,2014,2015.14,2016.18)
  const frame=skeleton(parent,118,4.39,i=>{
    const y=i*4.39,k=cuts.findIndex(t=>t>y)-1,f=phase(y,cuts[k],cuts[k+1]),top=crossSection(k+1)
    return crossSection(k).map(([x,z],j)=>[lerp(x,top[j][0],f),lerp(z,top[j][1],f)])
  },true)
  const b=new Batch()
  b.seed=.43
  for(let i=0;i<cuts.length-1;i++){
    const p=crossSection(i),q=crossSection(i+1)
    const y=cuts[i],t=cuts[i+1]
    b.lid(q,t,silver,3)
    let start=0
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      const a:XYZ=[p[j][0],y,p[j][1]],v:XYZ=[p[k][0],y,p[k][1]],c:XYZ=[q[k][0],t,q[k][1]],d:XYZ=[q[j][0],t,q[j][1]]
      // Share a horizontal coordinate across the fold. Both triangles
      // sample the same window bays and diagonal joints along their seam.
      const end=start+Math.hypot(v[0]-a[0],v[2]-a[2])
      if((i+j)%2){
        b.tri(a,v,c,silver,4,[start,end,end])
        b.tri(a,c,d,silver,4,[start,end,start])
        b.rod(a,c,.96,0xc3e6f0,6,8)
      }else{
        b.tri(v,a,d,silver,4,[end,start,start])
        b.tri(v,d,c,silver,4,[end,start,end])
        b.rod(v,d,.96,0xc3e6f0,6,8)
      }
      start=end
      b.rod(a,d,.71,steel,3,8)
      b.rod(c,d,.33,steel,3)
    }
  }
  for(let j=0;j<3;j++){
    const y=[0,92,215][j],h=[92,123,117][j]
    const x=-46+j*3.6
    b.box(x,y,-10,20,h,55,silver,4)
    b.box(x,y+h,-10,20,1,55,steel,3)
  }
  const glass=stageMesh(b,parent)
  const spire=new Batch()
  const q=crossSection(7)
  for(let j=0;j<8;j++){
    const a=q[j],c=q[(j+1)%8]
    const p:XYZ=[a[0],518,a[1]]
    const width=Math.hypot(c[0]-a[0],c[1]-a[1])
    spire.tri(p,[c[0],518,c[1]],[38,566,1],steel,4,[0,width,width*.5])
    spire.rod(p,[38,566,1],.62,silver,6)
  }
  const sections=[[518,11.3],[546,9.5],[602,5.8],[649,2],[678.9,.68]]
  for(let i=1;i<sections.length;i++){
    const [y,r]=sections[i-1],[t,s]=sections[i]
    spire.drum(38,1,y,t,r,s,steel,3,48)
    for(let h=y+3.8;h<t;h+=3.8){
      const band=lerp(r,s,(h-y)/(t-y))+.16
      spire.drum(38,1,h,h+.72,band,band,dark,3,40)
    }
  }
  for(const s of [-1,1])spire.rod([38+s*8,535,4],[38+s,666,2],.72,0xbdeaff,6)
  const top=stageMesh(spire,parent)
  const arms=[crane(parent,23,-14,.22),crane(parent,-18,20,2.91),crane(parent,-14,-18,4.37)]
  const flash=beacon(parent,[38,678.9,1],.021)
  return (s:Stage,y:number,t:number)=>{
    base(y); frame(s)
    glass(s.glass*4.39,s.finish)
    top(s.height>518?s.height:0,s.finish)
    arms.forEach((fn,i)=>fn(s.cranes>i,Math.min(s.height,537),t+i*2))
    flash(s.height>678,t)
  }
}

// Exchange 106 has an illuminated folded-glass crown in place of a mast.
function exchange(parent:T.Group){
  const b=new Batch()
  b.seed=10.6
  const section=(r:number):XZ[]=>circle(r,32,0,0,1,Math.PI/32).map(([x,z])=>{
    const k=r/Math.pow(x**6+z**6,1/6)
    return [x*k,z*k]
  })
  const bottom=section(38),top=section(31)
  const roof=405.6
  b.walls(bottom,top,0,roof,0x5886a4,11)
  for(let i=0;i<32;i++){
    const [x,z]=bottom[i],[xx,zz]=top[i]
    b.rod([x,0,z],[xx,roof,zz],.63,steel,3,6)
  }
  for(const y of [88,177,272,356,403]){
    const p=section(38.6-7*y/roof)
    b.walls(p,p,y-3,y+1,0x304052,3)
    b.walls(p,p,y+1,y+2,0xf9daa6,6)
  }
  b.lid(top,roof,dark)
  // Stagger the diamond vertices on alternate rings of the lantern.
  for(let j=0;j<4;j++){
    const ring=(row:number,i:number):XYZ=>{
      const [x,z]=top[(2*i+row%2)%32]
      const k=row%2===0?1:1.042
      return [x*k,roof+row*12,z*k]
    }
    for(let i=0;i<16;i++){
      const l=ring(j,i),r=ring(j,i+1)
      const k=i+j%2,peak=ring(j+1,k),side=ring(j+1,k+1)
      b.tri(l,r,peak,0x93b9d6,6)
      b.tri(peak,side,r,0x4e7491,6)
      b.rod(l,peak,.64,0xffebc4,6)
      b.rod(r,peak,.64,0xffebc4,6)
    }
  }
  b.slab(top,453,0.6,steel,3)
  const shell=stageMesh(b,parent)
  const corners=[3,19].map(i=>beacon(parent,[top[i][0],454,top[i][1]],.014))
  return (year:number,time:number)=>{
    const height=453.6*phase(year,2016,2018.6)
    shell(height,phase(year,2018.5,2019.8))
    for(const flash of corners)flash(height>=453.6,time)
  }
}

export function landmarks(scene:T.Scene) {
  const roots=sites.slice(1).map(p=>group(scene,...p))
  const updates=[petronas,menara,merdeka].map((fn,i)=>fn(roots[i]))
  const trx=group(scene,exchangeSite[0],0,exchangeSite[1])
  const updateExchange=exchange(trx)
  const wires:T.Mesh[]=[]
  for(const root of [...roots,trx]){
    const parts:T.Mesh[]=[]
    root.traverse(obj=>{if(obj instanceof T.Mesh)parts.push(obj)})
    for(const item of parts){
      const wire=wireOverlay(item.material as T.ShaderMaterial)
      const edges=new T.Mesh(item.geometry,wire)
      edges.visible=false
      item.add(edges);wires.push(edges)
    }
  }
  return (states:Stage[],y:number,t:number)=>{
    updateExchange(y,t)
    updates.forEach((fn,i)=>fn(states[i+1],y,t))
    for(const w of wires)w.visible=light.plan.value>.8
  }
}
