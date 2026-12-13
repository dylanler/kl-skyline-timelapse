import * as T from 'three'
import { Batch, circle, random, tau, XYZ, XZ } from './geometry'
import {cityMat,groundMat,residential,foliageMat,roadMat} from './light'
import {earlyGrounds,lake} from './park'
import {contactShadows} from './occlusion'
import {sign} from './heritage'
import {sites,exchangeSite,stadiumSite} from './history'
import {bukitNanas,merdekaPlaza,stadium} from './grounds'

// Distinct profiles break up the field of smaller offices and apartments.
const towers=[
  [-570,-215,253,63,0,1998],[-644,-85,166,54,3,1994],[-447,-492,164,59,2,1990],
  [-219,-396,178,52,3,2001],[-98,-182,153,44,1,1997],[93,-362,166,42,2,1999],
  [104,-549,217,56,0,2007],[469,-153,232,61,2,2011],[401,-135,150,51,3,2004],
  [562,-57,253,53,1,1998],[325,-238,151,41,0,2010],[-658,283,173,45,2,1994],
  [-924,-183,265,71,1,1994],[-720,-722,285,64,2,2008],[1295,-261,234,69,3,2010],
  [951,-1165,269,79,0,2018],[175,-1274,294,67,3,2013],[-702,681,207,56,0,1997]
]

function offices(scene:T.Scene){
  const b=new Batch()
  for(const [x,z,h,w,style,birth] of towers){
    b.birth=birth
    b.seed=style*.77+x
    const col=[0x517d8c,0xa6b7cd,0x516b92,0x918675][style]
    const steel=0xaab6be,gold=0xffbf68
    b.box(x,0,z,1.2*w,24,w,col,1)
    if(style===0){
      // A curved facade with successive offset sky gardens and a spine.
      b.drum(x-w*.26,z,0,h+24,w*.19,w*.15,steel,3,16)
      for(let k=0;k<7;k++){
        const y=h*k/7,t=h*(k+1)/7
        const r=w*(.52-.024*k)
        const p=circle(r,20,x+w*(.21-.046*k),z,.85)
        b.walls(p,p,y,t-3,col,1)
        b.slab(p,t-3,1,0x56824c)
        b.slab(p,t-4,.9,k%2?gold:steel,k%2?5:3)
      }
    }else if(style===1){
      // Paired wings frame a slot, with bridge floors below a raked parapet.
      for(const sign of [-1,1]){
        const u=x+sign*w*.283,t=h*(1+sign*.053)
        b.box(u,0,z,w*.43,t,w*.69,col,1)
        for(let i=-1;i<=1;i++){
          b.box(u+w*.197*i,0,z,w*.027,t,w*.713,steel,3)
        }
        for(const s of [-1,1]){
          const a:XYZ=[u-w*.215,t,z+s*w*.351],d:XYZ=[u+w*.215,t,z+s*w*.351]
          const c:XYZ=[d[0],t+14,d[2]]
          b.tri(a,d,c,0x6b96b6,3)
          b.rod(a,c,.87,gold,5)
        }
      }
      for(let i=1;i<5;i++)b.box(x,h*i*.18,z,w*.22,13,w*.51,0x456576,1)
    }else if(style===2){
      // Octagonal setbacks and a tiered lantern.
      let y=0
      for(const [end,r] of [[.68,.59],[.88,.5],[.98,.4],[1.045,.29],[1.09,.16]]){
        const t=end*h
        b.drum(x,z,y,t,r*w,r*w,col,1,8)
        b.drum(x,z,t-2,t,r*w+1,r*w+1,gold,5,8)
        y=t
      }
      b.drum(x,z,y,y+16,.13*w,.03*w,steel,3,12)
    }else{
      b.box(x,0,z,w*.68,h,w*.78,col,1)
      for(let j=0;j<3;j++){
        const u=x+(j-1)*w*.33,t=h*(1-.13*j)
        b.box(u,0,z,w*.32,t,w*.87,col,1)
        b.box(u,t,z,w*.33,2,w*.895,steel,3)
        for(let k=1;k<6;k++)b.box(u,t*k/6,z,w*.325,1.2,w*.9,steel,3)
      }
    }
  }
  // A pair of closer hotel terraces frames the gardens from across the lake.
  for(const side of [-1,1]){
    const x=side*416-3,z=718+side*34
    b.seed=side*2.16
    b.birth=0
    const ring=(r:number,offset=0):XZ[]=>circle(r,24,x+offset,z,.7).map(([u,v])=>{
      const dx=u-x-offset,dz=(v-z)/.7
      const f=r/(dx**4+dz**4)**.25
      return [x+offset+dx*f,z+dz*.7*f]
    })
    const levels=side===-1?6:5
    for(let i=0;i<levels;i++){
      const p=ring(41-i*1.27,side*i*2.6),y=22*i
      b.walls(p,p,y,y+20.25,side===1?0xa5b8c8:0x6995a0,1)
      b.slab(p,y+20.25,1.75,0xcdd7d4,3)
      const band=ring(41.33-i*1.27,side*i*2.6)
      b.walls(band,band,y+19.46,y+20.25,i%2?0xffb04f:0x70c8e8,5)
    }
    const y=levels*22
    b.drum(x+12*side,z,y,y+9,21,18,0x3e5660,1,20)
    b.box(x+11*side,y+7,z+17,52,10,2,0x202732)
    sign(scene,side<0?'SERI MELATI':'WISMA JAYA',x+11*side,y+12,z+18.2,51,9,side<0?'#ffcc72':'#8fe3ff')
    for(let i=-3;i<=3;i++)b.rod([x+11*side+i*7,y,z+17],[x+11*side+i*7,y+8,z+17],.48,0xbdc9dc,3)
    for(let i=-2;i<=2;i++)b.rod([x+11*side+i*6,y,z],[x+11*side+i*6,y+19+7*Math.cos(i),z],.35,0xbdc9dc,3)
  }
  b.mesh(cityMat,scene)
}

export function city(scene:T.Scene) {
  const rand=random(5287),pick=(a:number[])=>a[Math.floor(rand()*a.length)]
  const ao=contactShadows()
  groundMat.uniforms.contact={value:ao.texture}
  for(const [x,z,,w,,birth] of towers)ao.add(x,z,w,w,birth)
  for(const side of [-1,1])ao.add(side*416-3,718+side*34,80,62)
  for(const x of [-77,31])ao.add(x,178,88,88,1994)
  ao.add(339,-701,140,132,2016)
  const land=new Batch()
  land.face([-12000,0,-12000],[12000,0,-12000],[12000,0,12000],[-12000,0,12000],0x37433c,10)
  land.mesh(groundMat,scene).renderOrder=2
  const parks=new Map<number,Batch>()
  const [cx,,cz]=sites[2],[mx,,mz]=sites[3]
  function tree(x:number,y:number,z:number,s:number) {
    const tile=Math.floor(x/490)+16*Math.floor(z/490)
    if(!parks.has(tile))parks.set(tile,new Batch())
    const patch=parks.get(tile)!
    ao.add(x,z,s*1.64,s*1.64)
    const col=pick([0x1e432d,0x335634,0x45612f,0x36532d,0x274938,0x516139,0x4c672e])
    const n=5,angle=rand()*tau
    const p=circle(s,n,x,z,.86,angle),q=circle(.65*s,n,x-.13*s,z,1,angle)
    patch.rod([x,y,z],[x,y+s,z],.36,0x654132)
    patch.walls(circle(s*.47,n,x,z,1,angle),p,y+s*.39,y+s*.84,col,9)
    patch.walls(p,q,y+s*.84,y+s*1.32,col,9)
    for(let i=0;i<n;i++){
      const [a,b]=q[i],[c,d]=q[(i+1)%n]
      patch.tri([a,y+s*1.32,b],[c,y+s*1.32,d],[x,y+s*1.73,z],col,9)
    }
  }
  const clear=(x:number,z:number)=>Math.hypot((x+23)*.62,z-333)<162||Math.hypot(x+23,z-178)<143||Math.hypot(x-cx,z-cz)<211||
    Math.hypot(x-mx,z-mz)<153||Math.hypot(x-stadiumSite[0],z-stadiumSite[1])<148||
    Math.hypot(x-exchangeSite[0],z-exchangeSite[1])<95
  // A network of slightly curved arterial roads, with counterflowing light trails.
  const roads=new Batch()
  function street(p:XZ,q:XZ,w:number,u:number,elevated:boolean) {
    const l=Math.hypot(q[0]-p[0],q[1]-p[1])
    const h=elevated?12:.42
    const at=(t:XZ,n:number,y=h):XYZ=>[t[0]+n*(p[1]-q[1])/l,y,t[1]+n*(q[0]-p[0])/l]
    if(!elevated&&(clear(...p)||clear(...q)))return
    if(elevated){
      roads.box(p[0],0,p[1],2,h,2,0x969398)
      roads.rod(at(p,0,h-3),at(q,0,h-3),3.6,0x64585a)
    }
    roads.face(at(p,-w),at(q,-w),at(q,w),at(p,w),0x979197,8,u,l,-2,4)
    if(!elevated&&Math.hypot(...p)>1060)return
    for(const s of [-1,1]){
      roads.rod(at(p,w*s),at(q,w*s),.44,0xff9d36,5)
      roads.box(at(p,s*w)[0],h,at(p,s*w)[2],.21,5,.21,0x55566a)
      roads.box(at(p,s*w)[0],h+5,at(p,s*w)[2],1.32,.73,1.1,0xffbf56,5)
    }
  }
  const bend=(x:number)=>445+Math.sin(x*.0032+.69)*110
  for(let i=-36;i<=36;i++){
    let u=0
    for(let j=-36;j<36;j++){
      const x=i*72,z=j*72
      if(i%2===0) street([x,z],[x,z+72],i%6===0?10:5,u,false)
      if(i%2!==0) street([z,x],[z+72,x],i%5===0?9:5,u,false)
      u+=72
    }
  }
  for(let j=-120;j<120;j++)street([j*14,bend(j*14)],[j*14+14,bend(j*14+14)],8,j*14,true)
  roads.mesh(roadMat,scene)
  // Districts vary in age, density, block size and architectural style.
  const palette=[0x657389,0xc4b39d,0x6b8195,0x566b7c,0x957c69,0xa49da3,0x495369,0x769297,0x8c8880,0xe4dcd2,0x959aa8]
  for(let bx=-3;bx<3;bx++)for(let bz=-3;bz<3;bz++){
    const b=new Batch()
    for(let i=0;i<20;i++)for(let j=0;j<20;j++){
      const x0=(20*bx+i+.5)*72,z0=(20*bz+j+.5)*72
      const distance=Math.hypot(x0,z0)
      if(distance>4480||clear(x0,z0))continue
      const near=distance<1450
      if(Math.abs(Math.abs(x0)-416)<68&&Math.abs(z0-(718+Math.sign(x0)*34))<56)continue
      if(near&&towers.some(([x,z,,w])=>Math.hypot(x0-x,z0-z)<w*.6+29))continue
      const park=rand()<.115||Math.abs(bend(x0)-z0)<36
      if(park){
        if(near)for(let k=0;k<8;k++)tree(x0+rand()*46-23,0,z0+rand()*46-23,rand()*7+4)
        continue
      }
      const cluster=Math.sin(x0*.006)+Math.sin(z0*.011)+Math.cos((x0-z0)*.008)
      const number=near&&rand()>.46?2:1
      for(let k=0;k<number;k++){
        const x=x0+(number===2?k*29-14:rand()*16-8),z=z0+rand()*16-8
        const w=number===1?18+rand()*34:21+rand()*6,d=18+rand()*33
        const rot=.06*Math.sin(x*.003)+pick([-.13,.23,.08,-.23,-.07,0,0])
        const high=rand()
        let h=12+rand()*24+Math.pow(high,4)*(near?152:125)*(.8+.186*cluster)
        if(distance>2600)h*=1.21
        if(h>95 && z0< -320 && distance<1800 && cluster>.13) h*=1.27
        if(z>190&&z<1100&&Math.abs(x)<560)h*=.46
        if(z>0&&z<590&&Math.abs(x+23)<130)h=Math.min(h,44)
        if(Math.abs(x-339)<175&&z<0&&z>-690)h*=.59
        if(z>cz&&z<530&&Math.abs(x-cx+.26*(z-cz))<142)h=Math.min(h,42)
        const dz=z-stadiumSite[1]
        if(dz>0&&dz<1050&&Math.abs(x-stadiumSite[0]-.84*dz)<193)
          h=Math.min(h,24+.11*dz)
        if(z>620&&z<1350)h*=.5
        if(z>450&&z<1150&&Math.abs(x+23)<137)h=Math.min(h,17)
        if(Math.abs(x-339-(z+701)*.83)<90&&z>-701&&z<930)h=Math.min(h,22+(z+701)*.078)
        b.seed=rand()*34
        b.birth=rand()<(h>110?.79:.34)?1991+rand()*34:0
        if(near)ao.add(x,z,w*1.04+5,d*1.04+5,b.birth)
        const color=pick(palette)
        const round=near&&rand()<.075
        const layer=(y:number,height:number,s:number,col:number,kind:number)=>{
          if(round)b.drum(x,z,y,y+height,w*s*.53,w*s*.53,col,kind,14)
          else if(near&&h>70&&kind===1){
            // Chamfered corners return a narrow strip of the neighbouring sky.
            const a=w*s/2,c=d*s/2,r=Math.min(a,c)*(.21+.1*Math.sin(b.seed))
            const outline:XZ[]=[[-a+r,-c],[a-r,-c],[a,-c+r],[a,c-r],[a-r,c],[-a+r,c],[-a,c-r],[-a,-c+r]]
            const poly:XZ[]=outline.map(([u,v])=>[x+u*Math.cos(rot)-v*Math.sin(rot),z+v*Math.cos(rot)+u*Math.sin(rot)])
            b.walls(poly,poly,y,y+height,col,kind)
            b.lid(poly,y+height,0x737583)
          }
          else b.box(x,y,z,w*s,height,d*s,col,kind,rot)
        }
        const stepped=h>90&&b.seed%3<1.15
        if(stepped){
          layer(.11,h*.65,1,color,1)
          layer(h*.65,h*.21,.84,color,1)
          layer(h*.86,h*.14,.66,color,1)
        }else layer(.11,h,1,color,1)
        if(near){
          layer(h,1.4,stepped?.68:1.03,0x8b929a,0)
          if(rand()>.35)layer(.1,Math.min(16,h*.47),1.15,color,1)
          layer(h+1.4,rand()*7+2,.32+rand()*.29,0x69707a,0)
          b.box(x+w*.25,h+1,z+d*.24,4,2.5,6,0xb8b0a5)
          if(h>67&&!stepped){
            if(rand()>.35){
              const m=2+Math.floor(rand()*3)
              for(let s=1;s<m;s++)layer(h*s/m,1.22,1.025,0x8a919d,0)
            }
            if(rand()>.38)layer(h-.65,.94,1.047,pick([0xffc875,0xff996c,0x86c9ff,0xffebba]),5)
            if(rand()>.5){
              const mast=rand()*17+7
              b.box(x,h,z,.94,mast,.94,color)
              b.box(x,h+mast,z,1.6,1.8,1.6,0xff4128,5)
            }
            if(rand()>.65)layer(h+1.45,10,.8,color,1)
          }
        }
      }
    }
    b.mesh(residential,scene)
  }
  offices(scene)
  for(const patch of parks.values())patch.mesh(foliageMat,scene)
  bukitNanas(scene)
  stadium(scene)
  merdekaPlaza(scene)
  const course=earlyGrounds(scene),park=lake(scene)
  return (year:number)=>{
    ao.update(year)
    course(year)
    park(year)
  }
}
