export const kind = 'part'
// Editable brepjs operations; solved native sketches are in profiles.ts.
import { init } from 'brepjs'
import { blackPlastic } from '../src/materials.ts'
import { item } from '../src/bom.ts'
import { Design, assembly } from "../src/assembly.ts"
import { box, cylinder, cone, prism, copy, compound, union, cut, commonAll, round, bevel, mirror, matrix, loft, repair, finish, translated, addTool, subtractTool, placed } from "../src/geometry.ts"
import screw, { params as screwParams } from '../screw/model.ts'
import * as sketch from './profiles.ts'
import { component as external_fan } from "../noctua-nf-a4x10-5v-pwm/model.ts"

await init()
/** Ops part IDs: the printed clip, and the fan build step (fan, clip, three screws, cable plug) that compute/model.ts makes. */
export const fanItems = {
  clip: { id: 'v0-fan-mount', name: 'Fan mount clip', project: 'fan-mount', type: '3dprint' },
  step: { id: 'v0-fan', name: 'Fan' },
}

export const source = {"file": "hardware/freecad/v0-fan/v0-fan.FCStd", "sha256": "d03b390ee0781d20ccece54b814670b3442c1bf6b4f40ee86e09d54b7496535f"}
export const nativeParts = ["G00002", "FlexGap2"]
const dimensions = {
  outerEdgeFilletRadius: 1.0,
  clipPadLength: 2.5,
  flexPocketTool1Length: 1.9,
  flexPocketTool2Length: 1.9,
  drillToolLength: 2.5,
  countersinkTool1Radius1: 1.5,
  countersinkTool1Radius2: 2.5,
  countersinkTool1Height: 1.0,
  countersinkTool2Radius1: 1.5,
  countersinkTool2Radius2: 2.5,
  countersinkTool2Height: 1.0,
  countersinkTool3Radius1: 1.5,
  countersinkTool3Radius2: 2.5,
  countersinkTool3Height: 1.0,
  flexGapTool1Length: 2.5,
  flexGapTool2Length: 1.9,
}

function construct(p = dimensions, selectedPart?: string) {
  using design = new Design()
  const G00002 = design.feature("G00002", () => assembly({"v0-fan-clip": FlexGap2(), "v0-fan-hardware": FanHardware(), Screws: Screws()}))
  const Screws = design.feature('Screws', mountingScrews)
  const FlexGap2 = design.feature("FlexGap2", () => item(finish(cut(FlexGap1(), FlexGapTool2()), {"refine": true, "color": blackPlastic}), fanItems.clip))
  const FlexGap1 = design.feature("FlexGap1", () => finish(cut(Countersink3(), FlexGapTool1()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Countersink3 = design.feature("Countersink3", () => finish(cut(Countersink2(), CountersinkTool3()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Countersink2 = design.feature("Countersink2", () => finish(cut(Countersink1(), CountersinkTool2()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Countersink1 = design.feature("Countersink1", () => finish(cut(DrillHoles(), CountersinkTool1()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const DrillHoles = design.feature("DrillHoles", () => finish(cut(FlexPocket2(), DrillTool()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const FlexPocket2 = design.feature("FlexPocket2", () => finish(cut(FlexPocket1(), FlexPocketTool2()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const FlexPocket1 = design.feature("FlexPocket1", () => finish(cut(OuterEdgeFillet(), FlexPocketTool1()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const OuterEdgeFillet = design.feature("OuterEdgeFillet", () => finish(round(ClipPad(), p.outerEdgeFilletRadius, sketch.OuterEdgeFillet_edges, sketch.OuterEdgeFillet_curves), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const ClipPad = design.feature("ClipPad", () => finish(prism(sketch.ClipPad_profiles, [0.0, p.clipPadLength, 5e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const FlexPocketTool1 = design.feature("FlexPocketTool1", () => finish(prism(sketch.FlexPocketTool1_profiles, [0.0, p.flexPocketTool1Length, 3.7999999999999996e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const FlexPocketTool2 = design.feature("FlexPocketTool2", () => finish(prism(sketch.FlexPocketTool2_profiles, [0.0, p.flexPocketTool2Length, 3.7999999999999996e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const DrillTool = design.feature("DrillTool", () => finish(prism(sketch.DrillTool_profiles, [0.0, p.drillToolLength, 5e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const CountersinkTool1 = design.feature("CountersinkTool1", () => finish(cone(p.countersinkTool1Radius1, p.countersinkTool1Radius2, p.countersinkTool1Height), {"placement": {"position": [5.585384056478174, 1.5, 13.921332010323246], "quaternion": [-0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const CountersinkTool2 = design.feature("CountersinkTool2", () => finish(cone(p.countersinkTool2Radius1, p.countersinkTool2Radius2, p.countersinkTool2Height), {"placement": {"position": [9.263535147216619, 1.5, -11.797750487963892], "quaternion": [-0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const CountersinkTool3 = design.feature("CountersinkTool3", () => finish(cone(p.countersinkTool3Radius1, p.countersinkTool3Radius2, p.countersinkTool3Height), {"placement": {"position": [-14.848919203696969, 1.5, -2.12358152235732], "quaternion": [-0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const FlexGapTool1 = design.feature("FlexGapTool1", () => finish(prism(sketch.FlexGapTool1_profiles, [0.0, p.flexGapTool1Length, 5e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const FlexGapTool2 = design.feature("FlexGapTool2", () => finish(prism(sketch.FlexGapTool2_profiles, [0.0, p.flexGapTool2Length, 3.7999999999999996e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const FanHardware = design.feature("FanHardware", () => copy(components_FanHardware()))
  const components_FanHardware = design.feature("components_FanHardware", () => external_fan("FanHardware"))
  const selected: Record<string, () => any> = {G00002, FlexGap2, FanHardware}
  if (selectedPart) {
    if (!selected[selectedPart]) throw Error("Unknown part: " + selectedPart)
    return assembly({ [selectedPart]: selected[selectedPart]!() })
  }
  return assembly({"v0-fan": G00002()})
}

export default function build() { return construct(dimensions, 'FlexGap2') }
export function components() { return { Fan: construct(dimensions, 'FanHardware'), Screws: mountingScrews() } }
export function part(name: string) { return construct(dimensions, name) }

/** Three 90-degree M2 countersunk screws, seated in the existing clip countersinks. */
export function mountingScrews() {
  using fastener = screw({ ...screwParams.values, diameter: 2, length: 4, head: 'countersunk', headDiameter: 4, headHeight: 1 })
  const screws = sketch.DrillTool_profiles.map((loops: any) => {
    const [x, , z] = loops[0][0].circle[0]
    // The countersink radius is 1.5 mm at Y=1.5; the 1 mm neck seats at Y=1.
    return placed(fastener, { position: [x, 1, z], quaternion: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] })
  })
  try { return assembly(Object.fromEntries(screws.map((s, i) => [`Screw${i + 1}`, s]))) }
  finally { screws.forEach(s => s[Symbol.dispose]()) }
}
