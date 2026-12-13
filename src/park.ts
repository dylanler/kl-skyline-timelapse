import * as T from 'three'
import {Batch,circle,random,tau,XYZ,XZ} from './geometry'
import {archMat,atmosphere,light} from './light'
import {materialsGLSL} from './materials'
import {palm} from './grounds'
import {sign,flag,arcade} from './heritage'

const waterFragment=atmosphere+materialsGLSL+`
varying vec3 world;

// Intersect the reflected ray with the two stepped shafts and the lamps
// on the far bank. This works around the lake, including at grazing angles,
// without a second render of every window in the city.
vec3 towerReflection(vec3 dir,vec3 skyColor,float x){
  vec2 to=vec2(x,178.)-world.xz;
  float t=dot(to,dir.xz)/max(.0001,dot(dir.xz,dir.xz));
  float y=t*dir.y;
  float side=length(to-t*dir.xz);
  float radius=33.-step(90.,y)*2.-step(172.,y)*3.-step(246.,y)*3.-
    step(295.,y)*5.-step(328.,y)*4.-max(0.,y-360.)*.32;
  float shape=(1.-smoothstep(radius-2.,radius+2.,side))*step(0.,t)*step(y,410.);
  float window=hash(floor(vec2(y/4.1,side/3.2)));
  vec3 wall=mix(vec3(.028,.063,.104),vec3(.44,.64,1.),.36+.31*cos(side*1.5));
  wall+=vec3(1.6,.64,.25)*smoothstep(.74,.99,window);
  return mix(skyColor,wall,shape);
}
void main(){
  vec3 d=normalize(world-cameraPosition);
  vec2 p=world.xz;
  vec2 drift=vec2(.27,-.33)*time;
  vec2 waves=(texture2D(minerals,(p+drift)*vec2(.053,.125)).gb-.5)+
    (texture2D(minerals,(p.yx-drift*.6)*.029).gb-.5);
  float ripple=sin(dot(p,vec2(.73,3.8))+time*3.+waves.x*14.)*.013;
  vec3 n=normalize(vec3(.23*waves.x+ripple,1.,.25*waves.y+ripple));
  vec3 r=reflect(d,n);
  float fresnel=pow(1.-sat(dot(n,-d)),4.);
  vec3 reflection=probe(r,.135);
  reflection=towerReflection(r,reflection,-77.);
  reflection=towerReflection(r,reflection,31.);
  float bank=(225.-world.z)/min(-.02,r.z);
  float across=world.x+r.x*bank;
  float stripe=pow(.5+.5*cos(across*.49+waves.x*37.),4.);
  reflection+=vec3(1.31,.54,.12)*stripe*exp(-abs(bank*r.y-8.)*.058);
  vec3 c=mix(vec3(.012,.061,.075)*(1.-night*.74),reflection,.28+.66*fresnel);
  c+=pow(sat(dot(r,sun)),155.)*vec3(4.6,2.4,.59)*(1.-storm-night);
  float fountain=length((world.xz-vec2(-23.,319.))*vec2(.35,1.));
  c+=vec3(.08,.58,.8)*exp(-.08*abs(fountain-21.))*(.64+.36*sin(fountain*2.-time*4.));
  c=mix(c,vec3(.018,.13,.22),plan);
  gl_FragColor=vec4(c,1.);
}
`

function fountain(parent:T.Object3D){
  const points=new T.BufferGeometry()
  const data:number[]=[],seed=random(877)
  for(let i=0;i<54;i++){
    const a=i/54*tau
    for(let j=0;j<50;j++)data.push(a,seed(),seed(),i%3===0?1:0)
  }
  points.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(data.length/4*3),3))
  points.setAttribute('stream',new T.Float32BufferAttribute(data,4))
  const jets=new T.Points(points,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:light,
    vertexShader:`
      attribute vec4 stream;
      uniform float time;
      varying vec3 hue;
      varying float alpha;
      void main(){
        float a=stream.x;
        float f=fract(stream.y+time*.52);
        float h=4.5+(6.+12.*stream.w)*(.58+.42*sin(4.*a+time*1.68));
        float radius=1.-f*.42;
        float spread=(stream.z-.5)*f*3.;
        vec3 p=vec3(-23.+cos(a)*63.*radius+spread,1.+4.*h*f*(1.-f),319.+sin(a)*21.*radius);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(2500./-mv.z,1.,8.);
        hue=mix(vec3(.1,1.52,2.4),vec3(2.3,.79,.26),stream.w);
        alpha=.21+.48*(1.-f);
      }`,
    fragmentShader:`
      varying vec3 hue;
      varying float alpha;
      uniform float plan;
      void main(){
        float halo=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(hue,halo*alpha*(1.-plan));
      }`
  }))
  jets.frustumCulled=false
  parent.add(jets)
}

export function lake(scene:T.Scene){
  const park=new T.Group()
  scene.add(park)
  const bank=new Batch(),water=new Batch()
  const shore=(r:number):XZ[]=>circle(1,128).map(([x,z],i)=>{
    const t=i*tau/128
    const radius=(1+.073*Math.sin(5*t-.2)+.086*Math.cos(3*t))*r
    return [-23+x*179*radius,333+z*92*radius]
  })
  water.lid(shore(1.003),.61,0xffffff)
  water.mesh(new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:light,
    vertexShader:`varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:waterFragment
  }),park)
  bank.walls(shore(1),shore(1),.2,1.8,0xb9a792)
  bank.walls(shore(1),shore(1.076),1.8,1.8,0xa49181)
  bank.walls(shore(1.076),shore(1.23),1.75,.27,0x46673c)
  for(const r of [1,1.068])bank.walls(shore(r),shore(r+.007),1.85,1.85,0xffb251,5)
  const edge=shore(1.015),trees=shore(1.12)
  edge.forEach(([x,z],i)=>{
    if(i%2)return
    const [u,v]=trees[i]
    if(v>227)palm(bank,u,v,8+i%9)
    bank.drum(x,z,1.8,5.8,.22,.15,0x294243,0,6)
    bank.drum(x,z,5.7,7.1,.63,.76,0xffc66b,5,8)
    bank.drum(x,z,7.1,7.65,.95,.1,0x36252b,0,8)
  })
  bank.mesh(archMat,park)
  fountain(park)
  flag(park,103,210,37,16)
  flag(park,-149,210,37,16)
  arcade(park,-195,315,-1)
  arcade(park,156,298,1)
  sign(park,'SURIA KLCC',-23,24,209,50,7,'#ffdb87')
  return (year:number)=>{
    park.visible=year>1997.2
    park.scale.y=Math.min(1,Math.max(.001,(year-1997.2)/.72))
  }
}

// The former racecourse gives way to a staging yard between earthworks and
// the opening of the park. Everything remains reversible on the timeline.
export function earlyGrounds(scene:T.Scene){
  const track=new Batch(),work=new Batch(),randomSite=random(4501)
  const racecourse=new T.Group()
  scene.add(racecourse)
  const oval=(radius:number)=>circle(radius,80,-23,270,1,.034)
    .map(([x,z]):XZ=>[x+Math.sign(x+23)*79,z])
  track.slab(oval(129),.04,.37,0x617c40)
  track.walls(oval(129),oval(141),.32,.32,0x626064)
  track.walls(oval(124),oval(129),.49,.49,0xa0a596)
  for(let i=0;i<18;i++){
    const z=-93.5+i*11
    const w=157+2*Math.sqrt(10000-z*z)
    track.box(-23,.41,270+z,w,.06,11,i%2?0x648b3c:0x5d8134)
  }
  for(let j=0;j<4;j++){
    const r=104+j*5
    track.walls(oval(r),oval(r+.5),.56,.56,0xeebf85)
  }
  for(const [i,[x,z]] of oval(127).entries()){
    if(z>388&&Math.abs(x+23)<81)continue
    if(i%2===0)palm(track,x,z,8+i%5)
    if(i%5)continue
    track.drum(x,z,.1,22,.55,.31,0xd6ceb6,3,6)
    track.box(x,22,z,6,2,1,0x485864)
    for(let j=-1;j<=1;j++)track.box(x+j*1.9,22.2,z,1.63,1.42,1.4,0xffe4aa,5)
  }
  for(const offset of [-58,58]){
    flag(racecourse,-23+offset,407,32,12)
  }
  sign(racecourse,'KUALA LUMPUR',-23,13.7,409,56,7,'#ffd17d')
  track.walls(oval(101),oval(122),.52,.52,0xd09057)
  for(const r of [100,123]){
    const path=oval(r)
    path.forEach(([x,z],i)=>{
      const [u,v]=path[(i+1)%path.length]
      track.rod([x,2,z],[u,2,v],.19,0xffeace)
      track.rod([x,.4,z],[x,2,z],.13,0xeae3c8)
    })
  }
  for(let i=-6;i<=6;i++){
    const x=i*11-23
    track.box(x,.54,401,11,7,23,0xbcb9ac,7)
    track.box(x,7.54,404,11,9,8,0x42766d,2)
    track.box(x,7.41,406,11,.46,12,0xffd08d,6)
    for(let j=0;j<7;j++)track.box(x,7.54+j*1.18,389.7+j*1.62,11,1.18,1.65,j%2?0xdd9d62:0xecba84)
    track.rod([x,2,408],[x,19,408],.46,0xffedc8)
    track.rod([x,11,408],[x,23,398],.37,0x8f744d,3)
    track.rod([x,8,389],[x,20,389],.46,0xcab39b)
    for(const side of [-1,1]){
      const z=398+16*side
      track.face([x-5.5,19,z],[x+5.5,19,z],[x+5.5,24,398],[x-5.5,24,398],0xa8452e,7,0,11)
      track.rod([x-5.5,19,z],[x-5.5,24,398],.33,0xffe5bb)
      track.box(x,18.58,z,11,.45,.58,0xffc777,6)
    }
    track.box(x,24,398,11,.6,.86,0xe4985c)
  }
  for(let i=0;i<4;i++){
    const x=-162+i*92
    work.box(x,.11,326,80,.19,116,0x976f55)
    for(let j=0;j<13;j++){
      const z=285+Math.floor(j/4)*19,u=x-30+j%4*17
      if(i===2&&j<7)continue
      const color=[0x328294,0xb86738,0x7b8586,0x96784a][Math.floor(randomSite()*4)]
      const top=3+3*Math.floor(randomSite()*3)
      work.box(u,.31,z,14,top,5.2,color,7)
      work.box(u,top+.3,z,14.06,.24,5.33,0xd7d8c2)
    }
    for(let j=0;j<6;j++)work.drum(x+j*5-28,375,0,4,2.1,2.1,0xb99873,7,10)
    work.box(x+14,.34,368,32,9,15,0x81a0ac,2)
    work.box(x+14,9.34,368,33,.6,16,0xf0e9d4)
    for(const z of [273,348,387]){
      work.box(x-38,0,z,.53,16,.53,0x777d92)
      work.box(x-38,16,z,4,1,1.8,0xffce78,5)
    }
  }
  track.mesh(archMat,racecourse)
  const yard=work.mesh(archMat,scene)
  return (year:number)=>{
    racecourse.visible=year<1993.25
    yard.visible=year>=1993.25&&year<1997.2
  }
}
