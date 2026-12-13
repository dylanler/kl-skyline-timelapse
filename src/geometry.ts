import * as T from 'three'

export type XYZ = [number, number, number]
export type XZ = [number, number]
export const tau = Math.PI * 2
export const clamp = (n:number) => Math.max(0, Math.min(1,n))
export const phase = (n:number,a:number,b:number) => clamp((n-a)/(b-a))
export const lerp = (a:number,b:number,f:number) => a+(b-a)*f
export function random(seed: number) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296)
}

export function circle(radius:number, n=32, x=0,z=0, scale=1,angle=0) {
  return Array.from({length:n},(_,i):XZ=>[x+radius*Math.cos(i*tau/n+angle),z+radius*scale*Math.sin(i*tau/n+angle)])
}
export const scaled = (polygon:XZ[],s:number,dx=0,dz=0):XZ[] => polygon.map(([x,z])=>[dx+x*s,dz+z*s])

// All dimensions and wall UVs are metres. Batch a whole construction stage into one draw.
export class Batch {
  private positions:number[]=[]
  private uv:number[]=[]
  private tint:number[]=[]
  private flags:number[]=[]
  private indices:number[]=[]
  seed=0
  birth=0
  cuts:number[]=[]
  cut() { this.cuts.push(this.indices.length) }
  private vertex(p:XYZ,u:number,v:number,color:number,kind:number) {
    this.positions.push(...p)
    this.uv.push(u,v)
    this.tint.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255)
    this.flags.push(kind,this.seed,this.birth)
  }
  face(a:XYZ,b:XYZ,c:XYZ,d:XYZ,color:number,kind=0,u=0,width=1,v=a[1],height=d[1]-v){
    const i=this.positions.length/3
    this.vertex(a,u,v,color,kind)
    this.vertex(b,u+width,v,color,kind)
    this.vertex(c,u+width,v+height,color,kind)
    this.vertex(d,u,v+height,color,kind)
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  tri(a:XYZ,b:XYZ,c:XYZ,color:number,kind=0,u?:XYZ) {
    const i=this.positions.length/3
    for(const [j,p] of [a,b,c].entries())
      this.vertex(p,u?.[j]??p[0]+p[2]*.71,p[1],color,kind)
    this.indices.push(i,i+1,i+2)
  }
  lid(p:XZ[],y:number,color:number,kind=0) {
    let x=0,z=0
    for(const v of p){ x+=v[0]; z+=v[1] }
    const origin:XYZ=[x/p.length,y,z/p.length]
    for(let j=0;j<p.length;j++){
      const a=p[j], b=p[(j+1)%p.length]
      this.tri(origin,[a[0],y,a[1]],[b[0],y,b[1]],color,kind)
    }
  }
  walls(p:XZ[],q:XZ[],y:number,t:number,color:number,kind=0) {
    let u=0
    for(let j=0;j<p.length;j++) {
      const k=(j+1)%p.length,a=p[j],b=p[k],c=q[k],d=q[j]
      const w=Math.hypot(b[0]-a[0],b[1]-a[1])
      this.face([a[0],y,a[1]],[b[0],y,b[1]],[c[0],t,c[1]],[d[0],t,d[1]],color,kind,u,w)
      u+=w
    }
  }
  slab(p:XZ[],y:number,h:number,color:number,kind=0) {
    this.walls(p,p,y,y+h,color,kind)
    this.lid(p,y+h,color,kind)
  }
  drum(x:number,z:number,y:number,t:number,r:number,s:number,color:number,kind=0,n=32) {
    const a=circle(r,n,x,z),b=circle(s,n,x,z)
    this.walls(a,b,y,t,color,kind)
    this.lid(b,t,color,kind===1?0:kind)
  }
  // y is the bottom of a box
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,kind=0,rot=0) {
    const c=Math.cos(rot),s=Math.sin(rot)
    const a:XZ[]= [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+(w*i*c-d*j*s)*.5,z+(w*i*s+d*j*c)*.5])
    this.walls(a,a,y,y+h,color,kind)
    const [l,r,b,t]=a.map(([xx,zz]):XYZ=>[xx,y+h,zz])
    this.face(l,r,b,t,color,kind===1?0:kind)
    if(kind!==1) this.face([l[0],y,l[2]],[r[0],y,r[2]],[b[0],y,b[2]],[t[0],y,t[2]],color,kind)
  }
  rod(a:XYZ,b:XYZ,r:number,color:number,kind=0,n=4) {
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3(...a)).normalize()
    const side=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
    const other=new T.Vector3().crossVectors(axis,side)
    const start:XYZ[]=[],end:XYZ[]=[]
    for(let i=0;i<n;i++){
      const u=Math.cos(tau*i/n)*r,v=Math.sin(tau*i/n)*r
      const x=u*side.x+v*other.x,y=u*side.y+v*other.y,z=u*side.z+v*other.z
      start.push([a[0]+x,a[1]+y,a[2]+z])
      end.push([b[0]+x,b[1]+y,b[2]+z])
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      this.face(start[i],start[j],end[j],end[i],color,kind)
    }
  }
  mesh(material:T.Material,parent:T.Object3D) {
    const g=new T.BufferGeometry()
    g.setIndex(this.indices)
    for(const [k,a,n] of [['position',this.positions,3],['uv',this.uv,2],['tint',this.tint,3],['flags',this.flags,3]] as const)
      g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    const mesh=new T.Mesh(g,material)
    parent.add(mesh)
    return mesh
  }
}
