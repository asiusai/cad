/** Small analytic profiles and rigid frames shared by the handwritten models. */
import { getKernel, getEdges, getVertices, vertexPosition, fillet, chamfer, unwrap, type AnyShape, type Vec3 } from 'brepjs'
import { prism, placed, box, clean, repair, type Curve, type Pose } from './geometry.ts'

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
export const mul = (a: Vec3, k: number): Vec3 => [a[0]*k, a[1]*k, a[2]*k]
export const sub = (a: Vec3, b: Vec3) => add(a, mul(b,-1))
export const dot = (a: Vec3, b: Vec3) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
export const unit = (a: Vec3) => mul(a, 1/Math.hypot(...a))
export function direction(p: Pose, v: Vec3): Vec3 {
  const q = p.quaternion, xyz = q.slice(0,3) as Vec3
  return add(v, mul(add(mul(cross(xyz,v),q[3]),cross(xyz,cross(xyz,v))),2))
}
export const point = (p: Pose, v: Vec3) => add(direction(p,v),p.position)
export function pose(position: Vec3 = [0,0,0], axis: Vec3 = [0,0,1], degrees=0): Pose {
  const t=degrees*Math.PI/360, v=mul(unit(axis),Math.sin(t))
  return {position,quaternion:[...v,Math.cos(t)]}
}
export function inverse(p: Pose): Pose {
  const [x,y,z,w]=p.quaternion, result: Pose={position:[0,0,0],quaternion:[-x,-y,-z,w]}
  result.position=direction(result,mul(p.position,-1));return result
}
export function compose(a: Pose,b: Pose): Pose {
  const [x,y,z,w]=a.quaternion,[X,Y,Z,W]=b.quaternion
  return {position:point(a,b.position),quaternion:[w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z]}
}
export function polygon(points: number[][], radii: number[]=[]): Curve[] {
  const p=points.map(v=>[v[0]!,v[1]!,v[2]??0] as Vec3)
  const corners=p.map((b,i)=>{
    const before=sub(p[(i+p.length-1)%p.length]!,b), after=sub(p[(i+1)%p.length]!,b)
    const u=unit(before),w=unit(after),theta=Math.acos(Math.max(-1,Math.min(1,dot(u,w))))
    const radius=radii[i]??0
    if(radius<1e-8)return {start:b,end:b,mid:null}
    const distance=Math.min(radius/Math.tan(theta/2),Math.hypot(...before)*.45,Math.hypot(...after)*.45)
    const r=distance*Math.tan(theta/2),center=add(b,mul(unit(add(u,w)),r/Math.sin(theta/2)))
    return {start:add(b,mul(u,distance)),end:add(b,mul(w,distance)),mid:add(center,mul(unit(sub(b,center)),r))}
  })
  const result: Curve[]=[]
  corners.forEach((c,i)=>{
    const previous=corners[(i+corners.length-1)%corners.length]!.end
    if(Math.hypot(...sub(c.start,previous))>1e-8)result.push({line:[previous,c.start]})
    if(c.mid)result.push({arc:[c.start,c.mid,c.end]})
  })
  return result
}
export function rounded(w:number,h:number,r:number,cx=0,cy=0): Curve[] {
  const x=w/2-r,y=h/2-r,result:Curve[]=[]
  for(const [a,b,t] of [[x,y,0],[-x,y,90],[-x,-y,180],[x,-y,270]]) {
    const at=(d:number): Vec3=>[cx+a!+r*Math.cos(d*Math.PI/180),cy+b!+r*Math.sin(d*Math.PI/180),0]
    result.push({arc:[at(t!),at(t!+45),at(t!+90)]})
  }
  for(const [a,b] of [[[x,h/2],[-x,h/2]],[[-w/2,y],[-w/2,-y]],[[-x,-h/2],[x,-h/2]],[[w/2,-y],[w/2,y]]]) {
    const first:Vec3=[cx+a![0]!,cy+a![1]!,0],last:Vec3=[cx+b![0]!,cy+b![1]!,0]
    if(Math.hypot(...sub(first,last))>1e-8)result.push({line:[first,last]})
  }
  return result
}
export function extrude(curves: Curve[],z:number,height:number,frame?:Pose) {
  using s=prism([[curves]],[0,0,height])
  return placed(s,frame?compose(frame,pose([0,0,z])):pose([0,0,z]))
}
export function halfspace(at:Vec3,normal:Vec3,positive=false) {
  const axis=cross([0,0,1],unit(normal)),angle=Math.acos(unit(normal)[2])*180/Math.PI
  using s=box(300,300,200,[-150,-150,positive?0:-200])
  return placed(s,pose(at,Math.hypot(...axis)>1e-12?axis:[1,0,0],angle))
}
export function bounds(s:AnyShape) {
  const b=getKernel().boundingBox(s.wrapped)
  return {...b,size:sub(b.max,b.min),center:mul(add(b.max,b.min),.5)}
}
export function filletWhere(s:AnyShape,r:number,select:(bounds:ReturnType<typeof bounds>,edge:AnyShape)=>boolean,count?:number) {
  const edges=getEdges(s).filter(e=>select(bounds(e),e))
  if(count!==undefined&&edges.length!==count)throw Error(`Expected ${count} fillet edges, found ${edges.length}`)
  return unwrap(fillet(s as any,edges,r))
}
export function chamferWhere(s:AnyShape,r:number,select:(bounds:ReturnType<typeof bounds>,edge:AnyShape)=>boolean,count?:number) {
  const edges=getEdges(s).filter(e=>select(bounds(e),e))
  if(count!==undefined&&edges.length!==count)throw Error(`Expected ${count} chamfer edges, found ${edges.length}`)
  using result=unwrap(chamfer(s as any,edges,r))
  return repair(result)
}
