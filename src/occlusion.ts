import * as T from 'three'

// Bake soft near-field occlusion into the ground at one metre per texel.
// Each footprint has its own construction date so a future tower can't
// leave a shadow on a vacant lot when the timeline is rewound.
export function contactShadows() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')!
  const stamp=document.createElement('canvas')
  stamp.width=stamp.height=64
  const pen=stamp.getContext('2d')!
  const gradient=pen.createRadialGradient(32,32,6,32,32,32)
  gradient.addColorStop(0,'#000d')
  gradient.addColorStop(.56,'#0009')
  gradient.addColorStop(1,'#0000')
  pen.fillStyle=gradient
  pen.fillRect(0,0,64,64)
  const points:number[][]=[]
  const texture=new T.CanvasTexture(canvas)
  let previous=-1,active=-1
  return {
    texture,
    add(x:number,z:number,rx:number,rz:number,birth=0) {
      if(Math.abs(x)<1050&&Math.abs(z)<1050)points.push([x,z,rx,rz,birth])
    },
    update(date:number) {
      const quarter=Math.floor(date*4)
      if(previous===quarter)return
      previous=quarter
      const count=points.reduce((n,p)=>n+Number(quarter/4>=p[4]),0)
      if(count===active)return
      active=count
      ctx.fillStyle='#fff'
      ctx.fillRect(0,0,2048,2048)
      for(const [x,z,rx,rz,birth] of points){
        if(quarter/4<birth)continue
        ctx.drawImage(stamp,1024+x-rx,1024-z-rz,rx*2,rz*2)
      }
      texture.needsUpdate=true
    }
  }
}
