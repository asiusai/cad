import { test, expect } from 'bun:test'
import { getSolids, getFaces, isValid, getKernel } from 'brepjs'
import * as panda from '../panda/rev-a/model.ts'
import { board as pandaPCB } from '../panda/rev-a/geometry.ts'
import * as connector from '../molex-51021-0400/model.ts'
import * as usbC from '../usb-c/pcb/rev-a/model.ts'
import * as usbGeometry from '../usb-c/pcb/rev-a/geometry.ts'
import * as usbSpacer from '../usb-c/spacer/model.ts'
import { buildModel, disposeShapes } from './model.ts'
import { billOfMaterials } from './bom.ts'
import { common } from './geometry.ts'

test('Panda rev A counts the hand-fitted speaker separately without duplicating its geometry', async () => {
  const built = await buildModel(panda, undefined, 'panda/rev-a')
  try {
    const rows = billOfMaterials(built.tree, 'panda/rev-a')
    expect(rows.map(r => [r.id, r.quantity]).sort()).toEqual([['AS01508MS-SC14-WP', 1], ['panda/rev-a:pcb', 1]])
    expect(getSolids(built.main)).toHaveLength(357)
    expect((pandaPCB.source as any).surface_base_faces).toBe(17969)
    expect(pandaPCB.faces.length).toBeGreaterThan(17969)
    expect(getFaces(built.main)).toHaveLength(pandaPCB.faces.length + 252)
    const speaker = built.parts.find(p => p.name === 'Speaker')!
    expect(getSolids(speaker.shape)).toHaveLength(7)
    expect(getFaces(speaker.shape)).toHaveLength(252)
    expect(isValid(speaker.shape)).toBe(true)
  } finally { disposeShapes(built.owned) }
}, 60000)

test.each(['PCB', 'board'] as const)('USB-C %s separates its 17 solder posts without duplicating geometry', async name => {
  const built = await buildModel({ default: () => usbC.component(name) }, undefined, 'usb-c/pcb/rev-a')
  try {
    const rows = billOfMaterials(built.tree, 'usb-c/pcb/rev-a')
    expect(rows.map(r => [r.id, r.quantity]).sort()).toEqual([
      ['9022-0-00-15-00-00-33-0', 4], ['pin', 13], ['usb-c/pcb/rev-a:pcb', 1],
    ])
    expect(getSolids(built.main)).toHaveLength(132)
    expect((usbGeometry[name].source as any).surface_base_faces).toBe(6424)
    expect(usbGeometry[name].faces.length).toBeGreaterThan(6424)
    expect(getFaces(built.main)).toHaveLength(usbGeometry[name].faces.length + 63)
    const pcb = built.parts.find(p => p.name === 'PCB')!
    expect(getSolids(pcb.shape)).toHaveLength(111)
    expect(getFaces(pcb.shape)).toHaveLength(usbGeometry[name].faces.length)
    const pins = built.parts.filter(p => p !== pcb)
    expect(pins).toHaveLength(17)
    for (const pin of pins) {
      expect(getSolids(pin.shape)).toHaveLength(pin.name.startsWith('P') ? 1 : 2)
      expect(isValid(pin.shape)).toBe(true)
      if (pin.name.startsWith('P')) {
        const { min, max } = getKernel().boundingBox(pin.shape.wrapped)
        expect(max[0] - min[0]).toBeCloseTo(.508, 5)
        expect(max[1] - min[1]).toBeCloseTo(.508, 5)
        expect(min[2]).toBeCloseTo(-2.435, 5)
        expect(max[2]).toBeCloseTo(1.245, 5)
      }
    }
    expect(rows.every(r => r.role === 'Part' && !!r.project)).toBe(true)
  } finally { disposeShapes(built.owned) }
}, 60000)

test('USB-C spacer keeps the board and solder posts as inspection references', async () => {
  const built = await buildModel(usbSpacer, usbSpacer.params.values, 'usb-c/spacer')
  try {
    const rows = billOfMaterials(built.tree, 'usb-c/spacer')
    expect(rows.filter(r => r.role === 'Part')).toHaveLength(1)
    expect(rows.filter(r => r.role === 'Reference').map(r => [r.id, r.quantity]).sort()).toEqual([
      ['9022-0-00-15-00-00-33-0', 4], ['pin', 13], ['usb-c/pcb/rev-a:pcb', 1],
    ])
  } finally { disposeShapes(built.owned) }
}, 60000)

test('fan cable plug counts one housing and four separate contacts that fit its cavities', async () => {
  const built = await buildModel(connector, undefined, 'molex-51021-0400')
  try {
    const rows = billOfMaterials(built.tree, 'molex-51021-0400')
    expect(rows.map(r => [r.id, r.quantity]).sort()).toEqual([['0500798100', 4], ['0510210400', 1]])
    const housing = built.parts.find(p => p.name === 'Housing')!.shape
    expect(isValid(built.main)).toBe(true)
    for (const contact of built.parts.filter(p => p.name.startsWith('Contact'))) {
      using overlap = common(housing, contact.shape)
      expect(Math.abs(getKernel().volume(overlap.wrapped))).toBeLessThan(1e-6)
    }
  } finally { disposeShapes(built.owned) }
}, 60000)
