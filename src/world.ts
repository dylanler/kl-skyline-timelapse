import {weather} from './weather'
import { cinema } from './render'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {backdrop,light} from './light'
import {landmarks} from './landmarks'
import {city} from './city'
import {sites,Stage} from './history'
import {clamp,lerp,phase} from './geometry'

// Exact critically damped response to a fixed target over this frame. The
// velocities survive a change of destination, including a timeline reversal.
class Spring {
  velocity=0
  step(current:number,dest:number,dt:number,rate:number) {
    const gap=current-dest
    const k=this.velocity+rate*gap
    const decay=Math.exp(-rate*dt)
    this.velocity=(this.velocity-rate*k*dt)*decay
    return dest+(gap+k*dt)*decay
  }
}

export function world(canvas:HTMLCanvasElement, manual:()=>void) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
  const gl=renderer.getContext() as WebGL2RenderingContext
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  let fence:WebGLSync|null=null
  const camera=new T.PerspectiveCamera(34,1,1.4,16000)
  const scene=new T.Scene()
  backdrop(scene)
  const updateCity=city(scene)
  const atmosphere=weather(scene)
  const updateLandmarks=landmarks(scene)
  const pipeline=cinema(renderer,scene,camera)
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=true
  controls.maxPolarAngle=Math.PI*.505
  controls.minPolarAngle=.09
  controls.minDistance=40
  controls.maxDistance=4200
  controls.panSpeed=.6
  controls.rotateSpeed=.42
  controls.zoomSpeed=.83
  controls.autoRotateSpeed=.38
  let follow=true,flight=true,first=true,mode=0,zoom=1
  const target=new T.Vector3(),eye=new T.Vector3()
  const ax=new Spring(),ay=new Spring(),az=new Spring()
  const azimuth=new Spring(),pitch=new Spring(),distance=new Spring()
  const desired=new T.Spherical(),offset=new T.Vector3()
  const stop=()=>{
    follow=false;flight=false;zoom=1;manual()
    for(const spring of [ax,ay,az,azimuth,pitch,distance])spring.velocity=0
  }
  controls.addEventListener('start',stop)
  const nav=document.querySelector('nav')!,dock=document.getElementById('dock')!
  let halfHeight=1,halfWidth=1
  function fitView(){
    const w=innerWidth,h=innerHeight
    const narrow=clamp((1.19-w/h)/.7)
    camera.fov=34+11*narrow*narrow
    // Shift the optical centre into the unoccupied part of the screen. Orbit
    // and zoom then keep the subject centred between the two overlays.
    const unobstructed=document.getElementById('interface')!.inert
    const top=unobstructed?h*.087:nav.getBoundingClientRect().bottom+.043*h
    const bottom=unobstructed?h*.88:Math.max(top+h*.29,dock.getBoundingClientRect().top-((mode===0||mode===1)?Math.min(38,h*.038):12))
    camera.setViewOffset(w,h,0,(h-top-bottom)*.5,w,h)
    const focal=.5*h/Math.tan(camera.fov*Math.PI/360)
    halfHeight=.5*(bottom-top)/focal
    halfWidth=.45*w/focal
  }
  const layoutObserver=new ResizeObserver(fitView)
  layoutObserver.observe(nav)
  layoutObserver.observe(dock)
  new MutationObserver(fitView).observe(document.getElementById('interface')!,{attributeFilter:['inert']})
  function resize(){
    fitView()
    pipeline.resize()
    if(follow) flight=true
  }
  window.addEventListener('resize',resize)
  resize()
  function frame(id:number,states:Stage[],year:number){
    const s=states[id]
    const early=1-phase(year,1994.23,1994.86)
    const klcc=1-phase(year,2008,2014)
    const shift=Math.sin(phase(year,2012,2021)*Math.PI)
    const [x,y,z]=id?sites[id]:[-105*klcc+130*shift+31*early,0,174*early]
    const lift=clamp((260-s.height)/243)
    const el=id?[0,.071,.089,.042][id]+.74*lift:.018+early*.32+shift*.085
    const a=flight?[-.04*klcc+.06*shift,-.19,-.46,.69][id]:controls.getAzimuthalAngle()
    const sin=Math.sin(el),cos=Math.cos(el),sa=Math.sin(a),ca=Math.cos(a)

    // Solve the top and bottom frustum constraints in camera space. The
    // pinnacles sit at different depths, especially in the panorama.
    const up=cos/halfHeight+sin,down=cos/halfHeight-sin
    let upper=-Infinity,lower=-Infinity,width=0
    function include(px:number,pz:number,base:number,tip:number,pad:number){
      const depth=(px-x)*sa+(pz-z)*ca
      const side=(px-x)*ca-(pz-z)*sa
      const spread=id?pad*lift:0
      upper=Math.max(upper,up*tip+(cos-sin/halfHeight)*depth+Math.abs(cos-sin/halfHeight)*spread)
      lower=Math.max(lower,-down*base+(cos+sin/halfHeight)*(depth+spread))
      width=Math.max(width,(Math.abs(side)+pad)/halfWidth+depth*cos+tip*sin)
    }
    for(let i=1;i<sites.length;i++){
      const adjacentTwins=id===2&&i===1&&s.height>=421&&camera.aspect>1.4
      if(id&&id!==i&&!adjacentTwins)continue
      const [cx,cy,cz]=sites[i],stage=states[i]
      const craneTop=stage.cranes?Math.min(stage.height,[0,372,315,537][i])+46:0
      const tip=cy+Math.max(stage.height,craneTop)
      if(i===1){
        for(const k of [-54,54])include(cx+k,cz,cy,tip,51)
      }else{
        include(cx,cz,id===2?18:cy,tip,i===2?53:86)
        if(i===3&&stage.height>518)include(cx+38,cz+1,cy,tip,5)
      }
    }
    const centre=(upper-lower)/(up+down)
    const focus=id?lerp(y+10,centre,phase(s.height,0,100)):lerp(centre,54,early)
    const r=Math.max(upper-up*focus,lower+down*focus,width-sin*focus,id?410:1450-early*370)
    const offset=id===3?70*phase(s.height,350,600)*phase(camera.aspect,1,1.6):0
    target.set(x-ca*offset,focus,z+sa*offset)
    eye.set(sa*cos,sin,ca*cos).multiplyScalar(r).add(target)
  }
  let lastMotion=-1,lastRender=-2,prevYear=0,prevMood=-1,prevMode=-1
  let moving=false
  controls.addEventListener('change',()=>{moving=true})
  function move(id=mode){
    mode=id;fitView();follow=flight=true;zoom=1
  }
  return {
    move,
    zoom(f:number){const amount=zoom*f;stop();zoom=Math.max(.1,Math.min(10,amount))},
    update(states:Stage[],year:number,mood:number,auto:boolean,time:number,dt:number){
      light.year.value=year;light.time.value=time
      const speed=1-Math.exp(-dt*6)
      for(const [i,name] of (['storm','night','plan'] as const).entries()){
        const v=light[name]
        v.value=lerp(v.value,+(mood===i+1),speed)
        if(Math.abs(v.value-Math.round(v.value))<.001)v.value=Math.round(v.value)
      }
      if(follow){
        frame(mode,states,year)
        desired.setFromVector3(offset.copy(eye).sub(target))
        if(first){
          controls.target.copy(target);camera.position.copy(eye);flight=false
        }else{
          const aim=controls.target
          const speed=flight?8.4:13
          const yaw=controls.getAzimuthalAngle()
          const delta=desired.theta-yaw
          const shortest=Math.atan2(Math.sin(delta),Math.cos(delta))
          const angle=flight?azimuth.step(yaw,yaw+shortest,dt,speed):yaw
          const polar=pitch.step(controls.getPolarAngle(),desired.phi,dt,speed)
          const radius=Math.exp(distance.step(Math.log(camera.position.distanceTo(aim)),Math.log(desired.radius),dt,speed))
          aim.set(ax.step(aim.x,target.x,dt,speed),ay.step(aim.y,target.y,dt,speed),
                  az.step(aim.z,target.z,dt,speed))
          camera.position.setFromSphericalCoords(radius,polar,angle).add(aim)
          if(flight&&Math.abs(shortest)<.0008){flight=false;azimuth.velocity=0}
        }
        first=false
      }
      if(Math.abs(zoom-1)>.0001){
        const step=zoom**(1-Math.exp(-dt*12))
        camera.position.sub(controls.target).multiplyScalar(step).add(controls.target)
        zoom/=step
      }
      controls.autoRotate=auto&&!flight
      controls.dampingFactor=1-Math.exp(-dt*10)
      controls.update(dt)
      // Avoid queueing stale frames when scrubbing faster than the GPU can draw.
      if(fence){
        if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return
        gl.deleteSync(fence);fence=null
      }
      if(!light.sky.value.image||!light.ridges.value.image)return
      if(software){
        if(moving||prevYear!==year||auto||mood!==prevMood||mode!==prevMode||Math.abs(light.plan.value-(mood===3?1:0))>.02||Math.abs(light.storm.value-(mood===1?1:0))>.02||Math.abs(light.night.value-(mood===2?1:0))>.02)lastMotion=time
        const active=time-lastMotion<.21&&lastRender>0&&prevMode!==-1
        if(!active&&time-lastRender<.32&&prevMode!==-1)return
      }
      lastRender=time; moving=false;prevYear=year;prevMood=mood;prevMode=mode
      updateLandmarks(states,year,time)
      updateCity(year)
      atmosphere()
      pipeline.render(year,time,states.some(s=>s.cranes>0))
      fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    }
  }
}
