import * as T from 'three'
import {Batch,tau,XYZ} from './geometry'
import {archMat,light} from './light'

function paint(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  draw(canvas.getContext('2d')!)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function textile(map:T.Texture,cloth=false){
  return new T.ShaderMaterial({
    uniforms:{...light,art:{value:map}},side:T.DoubleSide,
    defines:cloth?{CLOTH:1}:{},
    vertexShader:`
    uniform float time;
    varying vec2 st;
    varying float shade;
    void main(){
      st=uv;
      vec3 p=position;
      shade=1.;
      #ifdef CLOTH
        float a=uv.x*9.-time*3.8+uv.y*.56+modelMatrix[3].x;
        p.z+=uv.x*(1.21*sin(a)+.39*sin(a*2.4));
        p.y-=uv.x*(1.51+.46*cos(a));
        shade=.8+.26*cos(a)+.13*cos(a*2.4);
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
      varying vec2 st;
      varying float shade;
      uniform sampler2D art,minerals;
      uniform float night,plan;
      void main(){
        vec3 c=texture2D(art,st).rgb;
        #ifdef CLOTH
          c*=shade*(.98-night*.47)*(.81+.31*texture2D(minerals,st*2.).r);
        #else
          c*=2.4+night;
        #endif
        gl_FragColor=vec4(mix(c,vec3(.018,.12,.21),plan),1.);
      }`
  })
}

export function sign(parent:T.Object3D,title:string,x:number,y:number,z:number,w:number,h:number,color:string){
  const map=paint(768,128,c=>{
    c.fillStyle='#0e1d29';c.fillRect(0,0,768,128)
    c.font='bold 88px Arial, sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.shadowColor=color;c.shadowBlur=10;c.fillStyle=color
    c.fillText(title,384,69,732)
    c.fillRect(0,2,768,2);c.fillRect(0,124,768,2)
  })
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),textile(map))
  panel.position.set(x,y,z)
  parent.add(panel)
  return panel
}

// Jalur Gemilang, fourteen stripes, crescent and fourteen-point federal star.
const jalur=textile(paint(896,448,c=>{
  for(let j=0;j<14;j++){
    c.fillStyle=j%2?'#fffaf0':'#ef1727'
    c.fillRect(0,32*j,896,32)
  }
  c.fillStyle='#06237f';c.fillRect(0,0,448,256)
  for(const [x,r,fill] of [[162,100,'#ffdc12'],[188,90,'#06237f']] as const){
    c.fillStyle=fill;c.beginPath();c.arc(x,128,r,0,tau);c.fill()
  }
  c.fillStyle='#ffdc12';c.beginPath()
  for(let j=0;j<28;j++){
    const a=(j/28-.25)*tau,r=j%2?34:79
    c.lineTo(287+Math.cos(a)*r,128+Math.sin(a)*r)
  }
  c.closePath();c.fill()
}),true)
export function flag(parent:T.Object3D,x:number,z:number,h:number,w:number){
  const pole=new Batch()
  pole.drum(x,z,0,h,.39,.17,0xbfcbd2,3,10)
  pole.drum(x,z,h,h+.8,.6,.21,0xffc260,6,10)
  pole.mesh(archMat,parent)
  const fabric=new T.Mesh(new T.PlaneGeometry(w,w*.5,26,7),jalur)
  fabric.position.set(x+w*.5,h-w*.25-.7,z)
  parent.add(fabric)
}

// A woven pucuk rebung border with gold, teal and vermilion diamonds.
const brocade=textile(paint(512,128,c=>{
  c.fillStyle='#06353d';c.fillRect(0,0,512,128)
  for(let j=0;j<=8;j++){
    for(const [r,col] of [[34,'#b97a24'],[28,'#193442'],[17,'#e49d45'],[10,'#8a1f15']] as const){
      c.fillStyle=col;c.beginPath()
      for(let i=0;i<4;i++)c.lineTo(j*64+r*Math.cos(tau*i/4),64+r*1.74*Math.sin(tau*i/4))
      c.closePath();c.fill()
    }
    for(const y of [6,122])c.fillRect(j*64-23,y-2,46,4)
  }
}),false)

export function arcade(parent:T.Object3D,x:number,z:number,side:number){
  const row=new T.Group()
  parent.add(row)
  row.position.set(x,0,z)
  row.rotation.y=-side*.98
  const b=new Batch(),gold=0xefbb71,cream=0xffe1b5
  for(let i=-2;i<=2;i++){
    const u=i*13,tint=[0x348786,0xb56845,0xe5b879,0x47789b,0x779368][i+2]
    b.box(u,0,-9,12.97,13,18,tint)
    // Terracotta ridges, a raised party wall and layered cornices.
    for(const s of [-1,1]){
      b.face([u-6.5,13.1,-9+s*10],[u+6.5,13.1,-9+s*10],[u+6.5,17,-9],[u-6.5,17,-9],0xb45030,7,0,13)
      b.tri([u+6.5*s,13,-19],[u+6.5*s,17,-9],[u+6.5*s,13,1],cream)
      for(let k=-6;k<=6;k++)b.rod([u+k,13.16,-9+10*s],[u+k,17.08,-9],.18,0xda723a)
    }
    for(const h of [5,12.1,13.1])b.box(u,h,0,13,.56,1.9,cream)
    for(let j=-1;j<=1;j++){
      const v=u+j*3.9
      b.box(v,6.4,.21,2.77,4.1,.33,0x13373c)
      b.box(v,.16,.17,3.67,4.74,.35,0xffbd65,6)
      for(let k=0;k<8;k++){
        const point=(a:number):XYZ=>[v+1.46*Math.cos(a),10.38+1.46*Math.sin(a),.49]
        b.rod(point(k*tau/16),point((k+1)*tau/16),.18,cream)
        b.box(v,6.6+k*.46,.47,2.64,.13,.27,0x55948a)
      }
      b.box(v+1.87,0,2.72,.5,5.3,.57,cream)
      b.box(v,4.85,1.76,4.43,.37,3.7,0x682e29)
      const lantern=new Batch()
      lantern.seed=u+j
      lantern.rod([v,4.9,3.5],[v,3.98,3.5],.045,gold,12)
      for(let k=0;k<8;k++){
        const ring=(n:number)=>.24+.39*Math.sin(n*tau/16)
        lantern.drum(v,3.5,3+k*.136,3+(k+1)*.136,ring(k),ring(k+1),0xff3612,12,12)
      }
      lantern.drum(v,3.5,2.86,3,.31,.31,gold,12,10)
      lantern.drum(v,3.5,2.34,2.86,.09,.04,0xff5b1a,12,6)
      lantern.mesh(archMat,row)
    }
    const trim=new T.Mesh(new T.PlaneGeometry(12.93,.91),brocade)
    trim.position.set(u,12.62,1.02)
    row.add(trim)
  }
  b.mesh(archMat,row)
  sign(row,side===1?'KEDAI KOPI':'BATIK NUSANTARA',0,5.67,3.61,12.9,1.57,'#ffb460')
}
