import * as T from 'three'
import {Batch, scaled, phase, circle, tau, XZ, XYZ} from './geometry'
import {archMat,light,surface} from './light'
import type {Stage} from './history'

const steel=0xacb2b4, amber=0xff971e
export function group(parent:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g);g.position.set(x,y,z)
  return g
}

export function stageMesh(b:Batch,parent:T.Object3D) {
  const mat=surface(true)
  mat.defines.CLIP_STAGE=1
  const mesh=b.mesh(mat,parent)
  return (height:number,occupied=1)=>{
    mesh.visible=height>0
    mat.uniforms.cutoff.value=height
    mat.uniforms.occupied.value=occupied
  }
}

export function site(parent:T.Group,size:number,start:number,foundation:number,ground:number){
  const pit=new Batch(),c=new Batch(),d=new Batch(),fence=new Batch()
  const r=size*.84,depth=size*.29
  // Terrace the retaining wall down to the pile bed in four cuts.
  for(let i=0;i<4;i++){
    const a=circle(r-i*2.3,32),b=circle(r-i*2.3-1,32),next=circle(r-(i+1)*2.3,32)
    const y=-depth*i/4
    pit.walls(a,b,y,y-depth/4,0xb68560-i*0x0a0e09,7)
    pit.walls(b,next,y-depth/4,y-depth/4,0xcca174-i*0x0a0806)
    for(let j=0;j<32;j++){
      const k=(j+1)%32
      pit.rod([b[j][0],y-depth/4,b[j][1]],[b[k][0],y-depth/4,b[k][1]],.24,0xf1c78e)
    }
  }
  pit.lid(circle(r-9.2,32),-depth,0x91654c)
  const floor=r-10
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const x=i*floor/4.2,z=j*floor/4.2
    if(Math.hypot(x,z)>floor)continue
    c.drum(x,z,-depth,-depth+4,1.78,1.78,0xddd4c4,0,8)
    for(const s of [-.74,.74]) c.box(x+s,-depth+4,z,.27,2.8,.27,0x795148)
  }
  d.slab(circle(r,32),-depth,depth+.7,0xb8ab97)
  for(let i=-floor;i<floor;i+=2.4){
    const l=2*Math.sqrt(floor*floor-i*i)
    d.box(i,.72,0,.32,.35,l,0x64514a)
    d.box(0,.98,i,l,.32,.32,0x665553)
  }
  const groundworks=pit.mesh(archMat,parent),piles=c.mesh(archMat,parent),raft=d.mesh(archMat,parent)
  const lip=circle(r+.4,32),outer=circle(size*.984,32)
  fence.walls(lip,outer,.36,.36,0xba9570)
  for(let j=0;j<32;j++){
    const k=(j+1)%32,[x,z]=outer[j]
    if(j%8!==0){
      fence.face([x,.3,z],[outer[k][0],.3,outer[k][1]],[outer[k][0],2.7,outer[k][1]],[x,2.7,z],j%2?0x6696aa:0xd2dddb)
    }
    const [u,v]=lip[j]
    fence.box(u,.1,v,.36,1.5,.36,amber)
    fence.rod([u,1.65,v],[lip[k][0],1.65,lip[k][1]],.18,amber)
    if(j%4===1){
      fence.box(x,0,z,.28,7,.28,steel)
      fence.box(x,7,z,2,1.4,1,0xffde90,5)
    }
    if(j%4===2){
      const a=tau*j/32,x0=(size*.916)*Math.cos(a),z0=(size*.916)*Math.sin(a)
      fence.box(x0,.4,z0,3,2.8,9,j%8===2?0xf69f2b:steel,0,a)
      fence.box(x0,3.2,z0,3.2,.3,9.2,0xd7e0e1,0,a)
    }
  }
  const huts=fence.mesh(archMat,parent)
  return (year:number)=>{
    const f=phase(year,start,foundation)
    const fill=phase(year,ground-.46,ground)
    groundworks.visible=year>=start&&year<ground
    groundworks.scale.y=.02+.98*f
    piles.visible=year>foundation&&fill<.45
    piles.position.y=-6*(1-phase(year,foundation,ground-.33))
    raft.visible=year>ground-.46&&year<ground+.36
    raft.position.y=-depth*(1-fill)
    huts.visible=year>=start&&year<ground+.54
  }
}
// Show the working floors between the leading core and the curtain wall.
// Completed floors below the glazing are omitted from the draw range.
export function skeleton(parent:T.Group,count:number,h:number,shape:(i:number)=>XZ[],wide:boolean){
  const frame=new Batch(),core=new Batch()
  const w=wide?24:15
  core.box(0,0,0,w,1,w,0xad9d8c)
  for(const s of [-1,1])for(let a=-w*.4;a<w*.5;a+=3.6){
    core.box(a,0,s*w*.5,.33,1,.22,0x625348)
    core.box(s*w*.5,0,a,.22,1,.33,0x625348)
  }
  const concrete=core.mesh(archMat,parent)
  frame.cut()
  for(let i=0;i<count;i++){
    const poly=scaled(shape(i),.96), y=i*h
    frame.slab(poly,y,.46,0xddd4c0)
    for(let j=0;j<poly.length;j+=Math.max(1,Math.floor(poly.length/16))){
      const [x,z]=poly[j], k=(j+Math.max(1,Math.floor(poly.length/16)))%poly.length
      frame.box(x,y,z,.77,h,.77,steel)
      frame.rod([x,y+h-.25,z],[poly[k][0],y+h-.25,poly[k][1]],.34,steel)
      if(j%2===0)frame.rod([x,y+h-.22,z],[0,y+h-.22,0],.31,0x8b7973)
    }
    frame.cut()
  }
  const rings=frame.cuts
  const m=surface(true),mesh=frame.mesh(m,parent)
  const deck=new Batch()
  deck.box(0,0,0,w+3,2,w+3,amber)
  for(let j=0;j<24;j++)deck.box(Math.cos(j*tau/24)*w*.56,1,Math.sin(j*tau/24)*w*.56,.24,4,.24,steel)
  const slip=deck.mesh(archMat,parent)
  return (s:Stage)=>{
    const first=Math.floor(s.glass),last=Math.ceil(s.floors)
    concrete.scale.y=Math.min(h*count,Math.max(.01,s.height))
    concrete.visible=slip.visible=s.height>0&&s.glass<count
    slip.visible=slip.visible&&s.floors<count
    slip.position.y=concrete.scale.y
    m.uniforms.cutoff.value=s.floors*h
    mesh.visible=last>first
    mesh.geometry.setDrawRange(rings[first],rings[last]-rings[first])
  }
}

export function crane(parent:T.Group,x:number,z:number,rot:number){
  const main=group(parent,x,0,z)
  const mast=new Batch(),arm=new Batch(),load=new Batch()
  const pivot=group(main)
  for(const a of [-1,1])for(const b of [-1,1])mast.box(a*1.65,0,b*1.65,.38,64,.38,amber)
  for(let j=0;j<16;j++)for(const a of [-1.65,1.65]){
    const d=j%2===0?1.65:-1.65
    mast.rod([d,j*4,a],[-d,j*4+4,a],.22,amber)
    mast.rod([a,j*4,d],[a,j*4+4,-d],.22,amber)
    mast.box(a,j*4,0,.25,.22,3.5,amber)
  }
  const column=mast.mesh(archMat,main)
  arm.box(0,0,0,5,3,5,amber)
  arm.box(-17,1.8,0,9,5,4,0x776255)
  arm.box(3,1,2,3.5,4,2.9,0xffdfab)
  arm.box(3,2,2.1,3.6,2.5,3.1,0x314459)
  for(const a of [-1.35,1.35]){
    arm.rod([-22,3,a],[56,3,a],.37,amber)
    arm.rod([a,3,a],[0,15,0],.47,amber)
  }
  arm.rod([-22,6,0],[56,6,0],.37,amber)
  arm.rod([-19,6,0],[0,15,0],.18,0x383237)
  for(const x of [19,48])arm.rod([x,6,0],[0,15,0],.15,0x383237)
  for(let i=-22;i<56;i+=3){
    for(const a of [-1.35,1.35]){
      const up=i%2===0
      arm.rod([i,up?3:6,up?a:0],[i+3,up?6:3,up?0:a],.25,amber)
    }
  }
  arm.box(55,4,0,2,2,2,0xff4a13,5)
  arm.mesh(archMat,pivot)
  const cable=new Batch()
  for(const a of [-.65,.65])cable.box(a,-1,0,.16,1,.16,0x212631)
  const cableMesh=cable.mesh(archMat,pivot)
  load.box(0,-1,0,2,2,2,amber)
  load.box(0,-4,0,12,.85,1,steel)
  for(const a of [-5,5])load.rod([0,0,0],[a,-4,0],.14,0x4e453c)
  const hook=load.mesh(archMat,pivot)
  return (on:boolean,y:number,t:number)=>{
    main.visible=on
    if(!on)return
    const high=y+31
    pivot.position.y=high
    column.scale.y=Math.min(1,high/64)
    column.position.y=Math.max(0,high-64)
    pivot.rotation.y=rot+.61*Math.sin(.41*t+rot)
    cableMesh.scale.y=23+Math.sin(t*.93+rot)*9
    hook.position.x=cableMesh.position.x=34+Math.sin(t*.57+rot)*12
    hook.position.y=3-cableMesh.scale.y
    cableMesh.position.y=3
  }
}

// A shared, finite halo preserves the red core against a bright sky. Size
// in angular units keeps the light visible on thin, distant antenna tips.
const beaconMap=(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#fff6bc')
  gradient.addColorStop(.075,'#ff9966')
  gradient.addColorStop(.14,'#ff2812bc')
  gradient.addColorStop(.25,'#ff392237')
  gradient.addColorStop(.56,'#ff362509')
  gradient.addColorStop(1,'#ff301700')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,128,128)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
})()

export function beacon(parent:T.Object3D,p:XYZ,size=.018){
  const mat=new T.SpriteMaterial({color:new T.Color(1.76,.82,.46),map:beaconMap,transparent:true,depthWrite:false,sizeAttenuation:false})
  const sprite=new T.Sprite(mat)
  sprite.position.set(...p)
  parent.add(sprite)
  return (on:boolean,t:number)=>{
    const pulse=(.5+.5*Math.sin(t*3+p[1]*.03))**3
    sprite.visible=on&&light.plan.value<.95
    sprite.scale.setScalar(size*(.86+.26*pulse))
    mat.opacity=(.76+.24*pulse)*(1-light.plan.value)
  }
}
