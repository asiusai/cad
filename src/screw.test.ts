import {expect, test} from 'bun:test'
import {getKernel, getSolids, isValid, getFaces} from 'brepjs'
import screw, {params} from '../screw/model.ts'
import * as mount from '../fan-mount/model.ts'
import {common} from './geometry.ts'
import {buildModel,disposeShapes} from './model.ts'
import {billOfMaterials} from './bom.ts'

test('T6 screw lengths use the correct head datum and the domed head is curved',()=>{
  const k=getKernel()
  using flat=screw({...params.values,head:'countersunk',length:4,headDiameter:4,headHeight:1})
  const b=k.boundingBox(flat.wrapped)
  expect(isValid(flat)).toBe(true)
  expect(b.max[2]-b.min[2]).toBeCloseTo(4,5)
  expect(b.min[2]).toBeCloseTo(-3,5)
  using dome=screw({...params.values,head:'domed',length:4})
  expect(isValid(dome)).toBe(true)
  expect(k.boundingBox(dome.wrapped).min[2]).toBeCloseTo(-4,5)
  expect(getFaces(dome).some(f=>k.surfaceType(f.wrapped)==='sphere')).toBe(true)
})

test('three M2x4 fan screws seat below the clip surface and remain BOM references for printing',async()=>{
  const k=getKernel()
  using screws=mount.mountingScrews()
  using clip=mount.default()
  using overlap=common(clip,screws)
  expect(isValid(screws)).toBe(true)
  expect(getSolids(screws)).toHaveLength(3)
  expect(Math.abs(k.volume(overlap.wrapped))).toBeLessThan(1e-7)
  for(const s of getSolids(screws)){
    const b=k.boundingBox(s.wrapped)
    expect(b.max[1]).toBeCloseTo(2,5)
    expect(b.min[1]).toBeCloseTo(-2,5)
  }
  const built=await buildModel(mount,undefined,'fan-mount')
  try {
    const row=billOfMaterials(built.tree,'fan-mount').find(r=>r.id==='screw:M2x4-T6-countersunk-d4-h1')
    expect(row?.quantity).toBe(3)
    expect(row?.project).toBe('screw')
    expect(row?.role).toBe('Reference')
    expect(getSolids(built.main)).toHaveLength(1)
  }finally{disposeShapes(built.owned)}
})
