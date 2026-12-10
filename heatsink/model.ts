export const kind = 'part'
// Editable brepjs operations; solved native sketches are in profiles.ts.
import { init, defineParams } from 'brepjs'
import { Design, assembly } from "../src/assembly.ts"
import { item } from "../src/bom.ts"
import { box, cylinder, cone, prism, copy, compound, union, cut, commonAll, round, bevel, mirror, matrix, loft, repair, finish, translated, addTool, subtractTool } from "../src/geometry.ts"
import * as sketch from './profiles.ts'
import { default as mechanical } from "./part.ts"

await init()
/** Ops part IDs of the heatsink parts. compute/model.ts uses them too. */
export const heatsinkItems = {
  heatsink: { id: 'heatsink', name: 'Heatsink', project: 'heatsink', type: 'cnc' },
  spacer: { id: 'patikil-spacer-2.6x5x1.5', name: 'Heatsink spacer, 2.6 x 5 x 1.5 mm', project: 'heatsink' },
  thermalPad: { id: 'thermalpads', name: 'Thermal pad, 30 x 15 mm' },
}

export const source = {"file": "hardware/freecad/v0-heatsink/v0-heatsink.FCStd", "sha256": "07f15721af1866468460d3d18d75b0204b559e84ddb9a8d416e1d5172e869ace"}
export const nativeParts = ["Body", "HeatsinkSpacer1", "HeatsinkSpacer2"]
export const params = defineParams({
  heatsinkSpacer1PadLength: {"type": "number", "default": 1.5000000000000002},
  heatsinkSpacer2PadLength: {"type": "number", "default": 1.5000000000000002},
})

function construct(p = params.values, selectedPart?: string) {
  using design = new Design()
  const Body = design.feature("Body", () => item(finish(mechanical("v0-heatsink"), {"color": [0.1411764705882353, 0.14901960784313725, 0.1607843137254902, 1.0]}), heatsinkItems.heatsink))
  const HeatsinkSpacer1 = design.feature("HeatsinkSpacer1", () => item(finish(copy(HeatsinkSpacer1Pad()), {"placement": {"position": [19.0112, 24.5638, 1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}}), heatsinkItems.spacer))
  const HeatsinkSpacer1Pad = design.feature("HeatsinkSpacer1Pad", () => finish(prism(sketch.HeatsinkSpacer1Pad_profiles, [0.0, 0.0, p.heatsinkSpacer1PadLength]), {"refine": true, "color": [0.6, 0.6, 0.6, 1.0]}))
  const HeatsinkSpacer2 = design.feature("HeatsinkSpacer2", () => item(finish(copy(HeatsinkSpacer2Pad()), {"placement": {"position": [-30.1812, -15.8573, 1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}}), heatsinkItems.spacer))
  const HeatsinkSpacer2Pad = design.feature("HeatsinkSpacer2Pad", () => finish(prism(sketch.HeatsinkSpacer2Pad_profiles, [0.0, 0.0, p.heatsinkSpacer2PadLength]), {"refine": true, "color": [0.6, 0.6, 0.6, 1.0]}))
  const selected: Record<string, () => any> = {Body, HeatsinkSpacer1, HeatsinkSpacer2}
  if (selectedPart) {
    if (!selected[selectedPart]) throw Error("Unknown part: " + selectedPart)
    return assembly({ [selectedPart]: selected[selectedPart]!() })
  }
  return assembly({"v0-heatsink": Body(), "v0-heatsink-spacer-1": HeatsinkSpacer1(), "v0-heatsink-spacer-2": HeatsinkSpacer2()})
}

export default function build(p=params.values) { return construct(p) }
export function part(name: string, p=params.values) { return construct(p, name) }
