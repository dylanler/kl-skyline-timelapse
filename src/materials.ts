import * as T from 'three'
import {random} from './geometry'

// A tileable height field with coarse aggregate, hairline scratches and fine
// pores. Pack albedo, two normal components and roughness in one mip chain.
export function mineralMap() {
  const rng=random(153), size=512
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  const texels=ctx.createImageData(size,size)
  const heights=new Float32Array(size*size)
  for(let count=4;count<=size;count*=2){
    const grid=Float32Array.from({length:count**2},()=>rng()-.5)
    const at=(u:number,v:number)=>grid[(u%count)+count*(v%count)]
    const amplitude=.31/Math.pow(count,.29)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x*count/size,v=y*count/size,i=Math.floor(u),j=Math.floor(v)
      const s=u-i,t=v-j
      heights[x+y*size]+=amplitude*(
        (at(i,j)*(1-s)+at(i+1,j)*s)*(1-t)+(at(i,j+1)*(1-s)+at(i+1,j+1)*s)*t)
    }
  }
  const h=(x:number,y:number)=>heights[(x+size)%size+(y+size)%size*size]
  for(let y=0;y<size;y++){
    const scratch=rng()<.08?.06:0
    for(let x=0;x<size;x++){
      const value=h(x,y)-scratch
      const i=4*(x+size*y),pixels=texels.data
      pixels[i]=151+value*508
      pixels[i+1]=128+920*(h(x-1,y)-h(x+1,y))
      pixels[i+2]=128+920*(h(x,y-1)-h(x,y+1)-scratch)
      pixels[i+3]=139-410*value+rng()*30
    }
  }
  ctx.putImageData(texels,0,0)
  const atlas=new T.CanvasTexture(canvas)
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping
  atlas.anisotropy=1
  return atlas
}

// The PMREM capture uses 128px faces. Three's CubeUV layout reserves at
// least 7 * 16 pixels per face for the high-roughness lobes.
export const materialsGLSL=`
#define ENVMAP_TYPE_CUBE_UV
#define CUBEUV_MAX_MIP 7.0
#define CUBEUV_TEXEL_WIDTH (1.0/384.0)
#define CUBEUV_TEXEL_HEIGHT (1.0/512.0)
#include <cube_uv_reflection_fragment>
uniform sampler2D environment;
uniform sampler2DShadow sunDepth;
uniform mat4 sunProjection;
const vec3 keyDir=vec3(.679,.442,-.586);
float visibility(vec3 p,vec3 n) {
  vec3 q=(sunProjection*vec4(p+1.15*n,1.)).xyz*.5+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>.5)return 1.;
  q.z-=.00038;
  vec2 a=vec2(.91,.46)/2048.;
  vec2 b=vec2(-a.y,a.x);
  float v=texture(sunDepth,q+vec3(a,0.))+texture(sunDepth,q-vec3(a,0.))+
          texture(sunDepth,q+vec3(b,0.))+texture(sunDepth,q-vec3(b,0.));
  return mix(v*.25,1.,smoothstep(.44,.5,edge));
}
vec3 probe(vec3 r,float rough) {
  vec3 light=textureCubeUV(environment,r,rough).rgb;
  light=mix(light,light.bgr*vec3(.29,.37,.51),storm);
  return mix(light,light.bgr*vec3(.024,.056,.135),night);
}
vec3 surfaceNormal(vec3 n,vec2 slope){
  vec3 tx=normalize(cross(n,abs(n.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.)));
  return normalize(n+tx*slope.x+cross(n,tx)*slope.y);
}
// Schlick Fresnel, GGX distribution and correlated Smith masking.
vec3 microfacet(vec3 n,vec3 v,vec3 l,float rough,vec3 f0){
  vec3 h=normalize(l+v);
  float nv=max(.001,dot(n,v)),nl=sat(dot(n,l)),nh=sat(dot(n,h));
  float a2=pow(rough,4.);
  float d=nh*nh*(a2-1.)+1.;
  float g=nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2);
  vec3 f=f0+(1.-f0)*pow(1.-sat(dot(v,h)),5.);
  return f*(.5*nl*a2)/(3.14159*d*d*max(g,.001));
}
`
