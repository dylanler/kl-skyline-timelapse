import * as T from 'three'
import {light} from './light'
import {random} from './geometry'

// A sweep of birds banks over the lake. Each wing has a shoulder and a
// flexible outer section, with a short glide between flapping cycles.
function flock(scene:T.Scene){
  const rng=random(681)
  const vertices:number[]=[],motion:number[]=[]
  for(let i=0;i<14;i++){
    const x=rng()*74,z=rng()*39,y=rng()*9+Math.abs(x-42)*.25
    const add=(a:number,b:number,c:number)=>{
      vertices.push(a,b,c)
      motion.push(x,y,z,i)
    }
    for(const side of [-1,1]){
      add(-.33,0,0);add(.32,0,0);add(-.08,.09,side*.12)
      add(-.16,0,0);add(.16,0,0);add(.19,.21,side*.49)
      add(-.16,0,0);add(.19,.21,side*.49);add(-.1,.14,side*.48)
      add(-.1,.14,side*.48);add(.19,.21,side*.49);add(-.32,-.01,side*.95)
      add(-.22,0,0);add(-.4,.03,side*.15);add(-.45,.03,0)
    }
  }
  const birds=new T.BufferGeometry()
  birds.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  birds.setAttribute('flight',new T.Float32BufferAttribute(motion,4))
  const mat=new T.ShaderMaterial({
    uniforms:light,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute vec4 flight;
      uniform float time;
      varying float edge;
      void main(){
        float a=time*.038-.55;
        float phase=flight.w+time*(10.+.27*flight.w);
        vec3 v=position;
        float glide=smoothstep(-.38,.6,sin(time*.77+flight.w));
        float flap=sin(phase-abs(v.z)*1.2)*glide;
        v.y+=.49*flap*abs(v.z)+v.z*(.4*sin(a*3.+flight.x)+.25);
        v.z*=.88-.16*abs(flap);
        vec3 centre=flight.xyz+vec3(24.+410.*sin(a),328.+5.*sin(a*3.+flight.w),909.+473.*cos(a));
        centre.y+=.88*sin(time+flight.z);
        vec3 dir=normalize(vec3(410.*cos(a),0.,-473.*sin(a)));
        vec3 p=centre+1.34*(dir*v.x+vec3(-dir.z*v.z,v.y,dir.x*v.z));
        vec4 mv=viewMatrix*vec4(p,1.);
        edge=smoothstep(36.,125.,-mv.z)*(1.-smoothstep(650.,1380.,-mv.z));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float edge;
      uniform float night,plan,storm;
      void main(){
        gl_FragColor=vec4(.027,.022,.03,edge*.91*(1.-plan)*(1.-night-.87*storm));
      }`
  })
  const group=new T.Mesh(birds,mat)
  group.frustumCulled=false
  scene.add(group)
  return group
}

export function weather(scene:T.Scene) {
  const birds=flock(scene),randomDrop=random(488)
  const streaks=new Float32Array(1450*6)
  for(let i=0;i<streaks.length;i+=6){
    const x=randomDrop(),y=randomDrop(),z=randomDrop()
    streaks.set([x,y,z,x,y,z],i)
  }
  const drops=new T.BufferGeometry()
  drops.setAttribute('position',new T.BufferAttribute(streaks,3))
  const rain=new T.LineSegments(drops,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:light,blending:T.AdditiveBlending,
    vertexShader:`
      varying float opacity;
      uniform float time;
      void main(){
        float end=mod(float(gl_VertexID),2.);
        float depth=3.+position.z*17.;
        vec2 p=fract(position.xy+vec2(-.51,-2.4)*time/depth);
        vec3 local=vec3((p-.5)*vec2(2.9,1.44)*depth,-depth);
        local.xy+=vec2(.045,.29)*end;
        gl_Position=projectionMatrix*vec4(local,1.);
        opacity=(.24-.16*end)*(1.-.58*position.z);
      }`,
    fragmentShader:`
      varying float opacity;
      uniform float storm;
      void main(){gl_FragColor=vec4(.21,.32,.5,opacity*storm);}
    `
  }))
  rain.frustumCulled=false
  scene.add(rain)

  // Thin layers of advected mist at different depths in the city valleys.
  const rng=random(741),haze=new T.Group()
  const mist=new T.ShaderMaterial({
    uniforms:light,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 coord;
      varying float fade;
      void main(){
        coord=uv;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        fade=smoothstep(340.,1400.,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float fade;
      uniform sampler2D minerals;
      uniform float night,plan,time,storm;
      void main(){
        vec2 st=coord-.5;
        vec2 drift=vec2(time*.006,time*.001);
        float vapor=texture2D(minerals,st*.81-drift).r;
        float tuft=texture2D(minerals,st*1.67+drift*.35).r;
        float alpha=(1.-smoothstep(.07,.5,length(st)))*smoothstep(.43,.86,vapor*.7+.3*tuft);
        vec3 c=mix(vec3(.45,.215,.134),vec3(.17,.203,.40),storm);
        c=mix(c,vec3(.064,.11,.28),night);
        gl_FragColor=vec4(c,alpha*fade*(.19+.36*storm)*(1.-plan));
      }`
  })
  const sheet=new T.PlaneGeometry(1,1)
  for(let i=0;i<24;i++){
    const plume=new T.Mesh(sheet,mist)
    plume.position.set(rng()*3470-1735,32+rng()*93,-2430+2200*rng())
    plume.scale.set(380+rng()*1080,120+143*rng(),1)
    plume.rotation.y=(rng()-.5)*1.76
    haze.add(plume)
  }
  scene.add(haze)
  return ()=>{
    birds.visible=light.night.value<.99&&light.plan.value<.98
    rain.visible=light.storm.value>.002
    haze.visible=light.plan.value<.99
  }
}
