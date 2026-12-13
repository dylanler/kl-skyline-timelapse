import * as T from 'three'
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js'
import {backdrop,light} from './light'

const fullscreen=`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`

// All light is accumulated before the single display transform. Threshold the
// individual samples so small, hot bulbs survive the first reduction.
const reduce=`
varying vec2 vUv;
uniform sampler2D frame;
uniform vec2 texel;
uniform bool extract;
vec3 tap(vec2 offset){
  vec3 rgb=texture2D(frame,vUv+offset*texel).rgb;
  if(!extract)return rgb;
  float peak=max(max(rgb.r,rgb.g),rgb.b);
  return min(rgb,vec3(12.))*smoothstep(1.06,2.15,peak);
}
void main(){
  vec2 d=extract?vec2(.5):vec2(1.2);
  vec3 c=tap(d)+tap(-d)+tap(vec2(-d.x,d.y))+tap(vec2(d.x,-d.y));
  gl_FragColor=vec4(c*.25,1.);
}
`

const finish=`
varying vec2 vUv;
uniform sampler2D frame,small,mediumGlow,wide;
uniform float night,storm,plan;
vec3 glow(sampler2D src){
  vec2 d=vec2(.78)/vec2(textureSize(src,0));
  return (texture2D(src,vUv+d).rgb+texture2D(src,vUv-d).rgb+
    texture2D(src,vUv+vec2(-d.x,d.y)).rgb+texture2D(src,vUv+vec2(d.x,-d.y)).rgb)*.25;
}
void main(){
  vec3 c=texture2D(frame,vUv).rgb;
  vec3 bloom=glow(small)*.37+glow(mediumGlow)*.38+glow(wide)*.48;
  c+=bloom*(.31+.09*night+.07*storm)*(1.-plan);
  vec2 p=vUv-.5;
  c*=1.-.49*dot(p,p);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  vec3 color=gl_FragColor.rgb;
  float luminance=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(luminance),color,1.045);
  // Keep a cool black point under the amber light.
  gl_FragColor.rgb=max(vec3(0.),color+vec3(.001,.002,.006)*(1.-luminance));
  #include <colorspace_fragment>
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  gl_FragColor.rgb+=grain*.009;
}
`

// The city's animated meshes share batches. Use their original vertex programs
// and construction limits for the directional shadow pass, including unfinished
// floors. Keep the light box fixed in metres so orbits never move the texels.
function sunShadows(renderer:T.WebGLRenderer,scene:T.Scene){
  const size=2048
  const depth=new T.DepthTexture(size,size)
  depth.compareFunction=T.LessEqualCompare
  depth.minFilter=depth.magFilter=T.LinearFilter
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:depth})
  light.sunDepth.value=depth
  const sun=new T.OrthographicCamera(-990,990,830,-830,1,4200)
  const focus=new T.Vector3(85,115,-90)
  sun.position.set(.679,.442,-.586).multiplyScalar(2050).add(focus)
  sun.lookAt(focus)
  sun.updateMatrixWorld()
  sun.layers.set(1)
  light.sunProjection.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
  const casters:{mesh:T.Mesh,surface:T.ShaderMaterial,shadow:T.ShaderMaterial}[]=[]
  const programs=new Map<T.ShaderMaterial,T.ShaderMaterial>()
  scene.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const surface=mesh.material as T.ShaderMaterial
    if(!surface.uniforms?.cutoff||surface.transparent||surface.defines.GROUND)return
    mesh.layers.enable(1)
    let shadow=programs.get(surface)
    if(!shadow){
      shadow=new T.ShaderMaterial({
        uniforms:{year:light.year,time:light.time,cutoff:surface.uniforms.cutoff},
        vertexShader:surface.vertexShader,
        defines:surface.defines.CLIP_STAGE?{CLIP_STAGE:1}:{},
        fragmentShader:`varying vec3 fx;
          uniform float cutoff;
          void main(){
            #ifdef CLIP_STAGE
            if(fx.z>cutoff+.001)discard;
            #endif
            gl_FragColor=vec4(0.);
          }`,
        side:T.DoubleSide,colorWrite:false
      })
      programs.set(surface,shadow)
    }
    casters.push({mesh,surface,shadow})
  })
  let stamp=-1,last=-1
  return (year:number,time:number,cranes:boolean)=>{
    if(year===stamp&&(!cranes||time-last<.09))return
    if(time-last<.045)return
    stamp=year;last=time
    for(const item of casters)item.mesh.material=item.shadow
    renderer.setRenderTarget(target)
    renderer.render(scene,sun)
    for(const item of casters)item.mesh.material=item.surface
    renderer.setRenderTarget(null)
  }
}

export function cinema(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  const shadows=sunShadows(renderer,scene)
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const gl=renderer.getContext() as WebGL2RenderingContext
  const samples:number[]=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)
  const frame=new T.WebGLRenderTarget(1,1,{type,samples:samples.find(n=>n<=4)??0})
  const mips=Array.from({length:5},()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}))
  const blur=new T.ShaderMaterial({
    uniforms:{frame:{value:frame.texture},texel:{value:new T.Vector2()},extract:{value:true}},
    vertexShader:fullscreen,fragmentShader:reduce,depthTest:false,depthWrite:false
  })
  const output=new T.ShaderMaterial({
    uniforms:{frame:{value:frame.texture},small:{value:mips[1].texture},
      mediumGlow:{value:mips[2].texture},wide:{value:mips[4].texture},
      night:light.night,storm:light.storm,plan:light.plan},
    vertexShader:fullscreen,fragmentShader:finish,depthTest:false,depthWrite:false
  })
  const quad=new FullScreenQuad(blur)
  const size=new T.Vector2()
  function resize(){
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
    renderer.setSize(innerWidth,innerHeight,false)
    renderer.getDrawingBufferSize(size)
    frame.setSize(size.x,size.y)
    for(const mip of mips){
      size.multiplyScalar(.5).ceil()
      mip.setSize(size.x,size.y)
    }
  }
  function environment(){
    // Capture the same tropical sky as the backdrop with an urban horizon
    // below it. Recolour the radiance in the shaders during weather changes.
    const skyScene=new T.Scene()
    backdrop(skyScene,true)
    const pmrem=new T.PMREMGenerator(renderer)
    const capture=pmrem.fromScene(skyScene,0,.1,10,{size:128})
    scene.environment=light.environment.value=capture.texture
    pmrem.dispose()
    skyScene.traverse(mesh=>{
      if(mesh instanceof T.Mesh){mesh.geometry.dispose();mesh.material.dispose()}
    })
  }
  return {resize,render(year:number,time:number,cranes:boolean){
    if(!scene.environment&&hdr)environment()
    shadows(year,time,cranes)
    renderer.setRenderTarget(frame)
    renderer.render(scene,camera)
    quad.material=blur
    let source=frame
    for(const mip of mips){
      blur.uniforms.frame.value=source.texture
      blur.uniforms.texel.value.set(1/source.width,1/source.height)
      blur.uniforms.extract.value=source===frame
      renderer.setRenderTarget(mip)
      quad.render(renderer)
      source=mip
    }
    quad.material=output
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }}
}
