import * as T from 'three'
import {Batch,circle,random,tau,XYZ,XZ} from './geometry'
import {archMat,groundMat,foliageMat} from './light'
import {sites,stadiumSite} from './history'

// Paths, planted verges and low podiums around the two adjoining sites.
export function palm(b:Batch,x:number,z:number,height:number){
  b.rod([x,0,z],[x,height,z],.34,0x8f7046,0,6)
  for(let i=0;i<10;i++){
    const a=i*tau/10+height,h=height+(i%3)
    const point=(r:number,y:number,s=0):XYZ=>[x+r*Math.cos(a)-s*Math.sin(a),y,z+r*Math.sin(a)+s*Math.cos(a)]
    const l=point(2.8,h+.9,-.88),r=point(2.8,h+1.3,.88),color=i%2?0x3b793e:0x749537
    b.tri([x,height,z],l,r,color,9)
    b.tri(l,r,point(5.3,h-1.8),color,9)
  }
}

export function merdekaPlaza(scene:T.Scene){
  const b=new Batch(),[x,,z]=sites[3]
  b.birth=2013
  const ring=(r:number)=>circle(r,48,x,z)
  b.walls(ring(86),ring(105),.26,.26,0xaf9f84)
  b.walls(ring(105),ring(111),.24,.24,0x556a35)
  b.walls(ring(111),ring(124),.19,.19,0x464549)
  for(const r of [86,105,111,124])b.walls(ring(r),ring(r+.48),.32,.32,0xffbc67,5)
  for(const [i,[u,v]] of circle(108,48,x,z).entries()){
    if(i%6===0)continue
    palm(b,u,v,8+i%5)
    b.box(u,.3,v,.35,5,.35,0x263642)
    b.box(u,5.3,v,1.1,.8,1.1,0xffca74,5)
  }
  b.birth=2018
  for(let j=0;j<4;j++){
    const p=circle(81-j*3,10,x,z,.94,.26)
    b.walls(p,p,j*6,j*6+5.4,0x437088,11)
    b.slab(p,j*6+5.4,.6,0xb7b9be,3)
    const trim=circle(81.25-j*3,10,x,z,.94,.26)
    b.walls(trim,trim,j*6+4.6,j*6+5.2,0xffbf63,6)
  }
  b.mesh(archMat,scene)
}

export function stadium(scene:T.Scene){
  const b=new Batch()
  // Two true straights connect the ends of the running track and terraces.
  const oval=(r:number):XZ[]=>circle(r,72,0,0,1,tau/144).map(([x,z])=>[x+Math.sign(x)*43,z])
  b.walls(oval(79),oval(95),.22,.22,0x485734)
  b.walls(oval(83),oval(87),.31,.31,0xd4b489)
  for(const [i,[x,z]] of oval(90).entries()){
    if(i%2===0)palm(b,x,z,8+i%5)
    else b.box(x,.3,z,.72,1.35,.72,0xffcf72,5)
  }
  for(const x of [-36,-18,0,18,36])for(const z of [-90,90])palm(b,x,z,10)
  b.slab(oval(79),.1,1.3,0x998878)
  b.slab(oval(70),1.4,3,0xd8cdb7,7)
  b.slab(oval(51),4.4,.25,0xc46442)
  for(let lane=1;lane<=8;lane++){
    const r=39+lane*1.25
    b.walls(oval(r),oval(r+.14),4.66,4.66,0xffdcba)
  }
  b.slab(oval(39),4.65,.15,0x64a435)
  for(let i=0;i<12;i++)b.box((i-5.5)*8.75,4.81,0,8.75,.05,66,i%2?0x76b841:0x64a738)
  b.walls(circle(9.1),circle(9.5),4.94,4.94,0xf9f9e7)
  b.box(0,4.88,0,.45,.06,66,0xf9f9e7)
  for(const k of [-1,1]){
    b.box(0,4.88,33*k,105,.06,.45,0xf9f9e7)
    b.box(52.5*k,4.88,0,.45,.06,66,0xf9f9e7)
    b.box(36*k,4.88,0,.45,.06,40,0xf9f9e7)
    for(const l of [-1,1])b.box(44*k,4.88,l*20,16.5,.06,.45,0xf9f9e7)
  }
  for(let i=0;i<13;i++){
    const y=4.65+i*.96,r=51+i*1.45
    const p=oval(r),q=oval(r+1.45)
    b.walls(p,p,y,y+.96,i%4===0?0xb34927:0xe29a4a)
    b.walls(p,q,y+.96,y+.96,i%4===0?0xf7d2a0:0xedb64a)
  }
  b.walls(oval(70),oval(70),4.4,17.3,0xd3b792,7)
  b.walls(oval(67),oval(71),17.3,17.3,0xffe5b2,6)
  // A single cantilevered shell shades the main grandstand.
  for(let i=-6;i<=6;i++){
    const x=8*i
    b.rod([x,3,-70],[x,23,-68],.74,0xe9d8bd)
    b.face([x-4,23,-72],[x,24.4,-72],[x,29,-50],[x-4,27,-50],0xede2ce)
    b.face([x,24.4,-72],[x+4,23,-72],[x+4,27,-50],[x,29,-50],0xfff1d9)
  }
  for(const k of [-1,1])for(const l of [-1,1]){
    const x=k*84,z=l*52
    b.rod([k*91,0,l*58],[x,47,z],1.53,0xf6e8ca,0,10)
    b.box(x,46,z,11,6,2,0x393e49)
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)
      b.box(x+i*2,46.2+j*2,z,1.72,1.66,2.4,0xffefcd,5)
  }
  const mesh=b.mesh(archMat,scene)
  mesh.position.set(stadiumSite[0],0,stadiumSite[1])
  mesh.rotation.y=.55
}

export function bukitNanas(scene:T.Scene){
  const [cx,,cz]=sites[2],rand=random(3353)
  const land=new Batch()
  const hill=(a:number,r:number)=>Math.max(0,61-Math.max(0,r-47)*(.45+.056*Math.sin(a*5)))
  const ring=(r:number)=>circle(r,64,cx,cz).map(([x,z],k):XYZ=>[x,hill(tau*k/64,r),z])
  for(let j=0;j<18;j++){
    const p=ring(j*12),q=ring((j+1)*12)
    p.forEach((a,i)=>land.face(a,q[i],q[(i+1)%q.length],p[(i+1)%p.length],0x254329,10))
  }
  land.mesh(groundMat,scene).renderOrder=2
  const b=new Batch()
  const leaves=[0x286739,0x347d45,0x4b8b35,0x286245,0x1e533a,0x5d8e31,0x6a993e]
  // Broad, irregular crowns at several heights overlap above the understory.
  function crown(x:number,y:number,z:number,r:number){
    const tint=leaves[Math.floor(rand()*leaves.length)],a=rand()*tau
    const p=circle(r,7,x,z,.86,a).map(([u,v]):XZ=>[u+(.5-rand())*r*.34,v+(.5-rand())*r*.34])
    const q=circle(.67*r,7,x+r*.11,z,.89,a+.22)
    b.walls(circle(r*.53,7,x,z,1,a),p,y-.83*r,y,tint,9)
    b.walls(p,q,y,y+r*.51,tint,9)
    for(let i=0;i<7;i++){
      const [u,v]=q[i],[s,t]=q[(i+1)%7]
      b.tri([u,y+r*.51,v],[s,y+r*.51,t],[x,y+r*.8,z],tint,9)
    }
  }
  const inner=circle(54,64,cx,cz),outer=circle(60,64,cx,cz)
  b.walls(inner,outer,58.65,56.23,0x96765c)
  for(let i=0;i<840;i++){
    const a=rand()*tau,r=61+rand()**.7*127
    const x=cx+r*Math.cos(a),z=cz+r*Math.sin(a),y=hill(a,r)
    const size=6+rand()*7,h=size*(.9+rand()*.83)+(i%11===0?11:0)
    b.rod([x,y-2,z],[x,y+h,z],.56,0x5d4b32)
    crown(x,y+h,z,size)
    if(i%3===0)crown(x+.6*size,y+h+size*.38,z-.43*size,size*.71)
  }
  b.mesh(foliageMat,scene)
}
