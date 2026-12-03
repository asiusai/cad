/** Build a project in the browser's kernel and export exact geometry for native comparisons. */
import { resolve, join } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { init, isValid, toBREP, getSolids, getKernel, unwrap, compound } from 'brepjs'
import { buildModel, disposeShapes } from './model.ts'
await init()
const [name, destination, ...requested] = Bun.argv.slice(2)
const includeComponents = requested.includes('--include-components')
if (includeComponents) requested.splice(requested.indexOf('--include-components'), 1)
const selected=requested[0]==='--checks'?undefined:requested[0]
const checks=requested[0]==='--checks'?requested.slice(1):[]
if(!name||!destination)throw Error('Usage: bun src/verify.ts <project> <output> [part]')
const module = await import(resolve(import.meta.dir,'..',name,'model.ts'))
const params={...module.params?.values,...(selected?{part:selected}:{})}
const started=performance.now()
const built=await buildModel({...module,default:selected ? () => module.part(selected, params) : module.default,components:includeComponents ? module.components : undefined},params,name)
if (includeComponents) {
  built.main = compound(built.parts.map(part => part.shape))
  built.owned.add(built.main)
}
await mkdir(destination,{recursive:true})
try {
  const kernel=getKernel(),solids=getSolids(built.main)
  const bounds = (s: any) => {
    const k=kernel as any
    return k.retainedKernelOwner.getBoundingBox(k.shapeId(s.wrapped), {precise:false})
  }
  const result={project:name,part:selected??'assembly',valid:isValid(built.main),solids:solids.length,
    bounds:bounds(built.main),

    parts:built.parts.map(p=>({id:p.id,name:p.name,valid:isValid(p.shape),solids:getSolids(p.shape).length})),
    milliseconds:performance.now()-started}
  await Bun.write(join(destination,'model.brep'),unwrap(toBREP(built.main)))
  await Bun.write(join(destination,'metrics.json'),JSON.stringify(result,null,2)+'\n')
  const findPart = (shape: any, name: string): any => {
    const visit = (entries: any): any => {
      for (const [label, child] of Object.entries(entries || {})) {
        if (label === name && (child as any)?.wrapped) return child
        const found = (child as any)?.wrapped ? findPart(child, name) : visit(child)
        if (found) return found
      }
    }
    return visit(shape.cadParts)
  }
  for (const name of checks) {
    const existing = built.parts.find(part => part.name === name)?.shape ?? findPart(built.main, name)
    if (module.part) {
      using part = module.part(name, params)
      if (!isValid(part)) throw Error('Invalid check part: ' + name)
      await Bun.write(join(destination,'check-'+name+'.brep'),unwrap(toBREP(part)))
    } else {
      const part = existing ?? (checks.length===1 ? built.main : undefined)
      if (!part) throw Error('Missing check part: ' + name)
      await Bun.write(join(destination,'check-'+name+'.brep'),unwrap(toBREP(part)))
    }
  }
  console.log(name,selected??'assembly',result.valid?'VALID':'INVALID',result.solids,'solids',Math.round(result.milliseconds)+'ms')
  if(!result.valid)process.exitCode=1
} finally {disposeShapes(built.owned)}
