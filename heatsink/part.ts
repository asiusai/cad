// Editable brepjs operations; solved native sketches are in profiles.ts.
import { init, defineParams } from 'brepjs'
import { Design, assembly } from "../src/assembly.ts"
import { box, cylinder, cone, prism, copy, compound, union, cut, commonAll, round, bevel, mirror, matrix, loft, repair, finish, translated, addTool, subtractTool } from "../src/geometry.ts"
import * as sketch from './part-profiles.ts'

await init()

export const source = {"file": "hardware/freecad/v0-heatsink/v0-heatsink.FCStd", "sha256": "07f15721af1866468460d3d18d75b0204b559e84ddb9a8d416e1d5172e869ace"}
export const nativeParts = ["LowerMountPostShoulder"]
export const params = defineParams({
  part: {"type": "choice", "default": "assembly", "options": ["assembly", "LowerMountPostShoulder"]},
  padLength: {"type": "number", "default": 2.0},
  mountingHolesLength: {"type": "number", "default": -100.0},
  finsLength: {"type": "number", "default": 6.899999999999999},
  finMountClearanceLength: {"type": "number", "default": -2.0},
  solidMountingTabLength: {"type": "number", "default": 8.899999999999999},
  fanOpeningLength: {"type": "number", "default": -6.899999999999999},
  fanScrewHolesLength: {"type": "number", "default": -2.0},
  fanCableSlotLength: {"type": "number", "default": -6.899999999999999},
  secondPandaTowerLength: {"type": "number", "default": 8.899999999999999},
  sharedMountingBoresLength: {"type": "number", "default": -100.0},
  postToolClearanceLength: {"type": "number", "default": -6.899999999999999},
  mountTabToolRadiusRadius: {"type": "number", "default": 2.0},
  pandaUSBClearanceLength: {"type": "number", "default": -2.0},
  dragonDiodeClearanceLength: {"type": "number", "default": 1.0},
  outsideCornerRoundsRadius: {"type": "number", "default": 1.0},
  frontCornerRoundsRadius: {"type": "number", "default": 0.5},
  mountPostCornerRoundsRadius: {"type": "number", "default": 1.0},
  cableEndRoundsRadius: {"type": "number", "default": 0.4},
  finEndRoundsRadius: {"type": "number", "default": 0.5},
  pandaHeaderClearanceLength: {"type": "number", "default": -10.899999999999999},
  roundedMountPostLength: {"type": "number", "default": -10.899999999999999},
  lowerMountPostShoulderLength: {"type": "number", "default": -2.0},
})

export default function build(_name = "v0-heatsink") {
  const p = params.values
  using design = new Design()
  const Pad = design.feature("Pad", () => finish(prism(sketch.Pad_profiles, [0.0, 0.0, p.padLength]), {"refine": true}))
  const MountingHoles = design.feature("MountingHoles", () => finish(subtractTool(Pad(), prism(sketch.MountingHoles_profiles, [-0.0, -0.0, p.mountingHolesLength])), {"refine": true}))
  const Fins = design.feature("Fins", () => finish(addTool(MountingHoles(), prism(sketch.Fins_profiles, [0.0, 0.0, p.finsLength])), {"refine": true}))
  const FinMountClearance = design.feature("FinMountClearance", () => finish(subtractTool(Fins(), prism(sketch.FinMountClearance_profiles, [-0.0, -0.0, p.finMountClearanceLength])), {"refine": true}))
  const SolidMountingTab = design.feature("SolidMountingTab", () => finish(addTool(FinMountClearance(), prism(sketch.SolidMountingTab_profiles, [0.0, 0.0, p.solidMountingTabLength])), {"refine": true}))
  const FanOpening = design.feature("FanOpening", () => finish(subtractTool(SolidMountingTab(), prism(sketch.FanOpening_profiles, [-0.0, -0.0, p.fanOpeningLength])), {"refine": true}))
  const FanScrewHoles = design.feature("FanScrewHoles", () => finish(subtractTool(FanOpening(), prism(sketch.FanScrewHoles_profiles, [-0.0, -0.0, p.fanScrewHolesLength])), {"refine": true}))
  const FanCableSlot = design.feature("FanCableSlot", () => finish(subtractTool(FanScrewHoles(), prism(sketch.FanCableSlot_profiles, [-0.0, -0.0, p.fanCableSlotLength])), {"refine": true}))
  const SecondPandaTower = design.feature("SecondPandaTower", () => finish(addTool(FanCableSlot(), prism(sketch.SecondPandaTower_profiles, [0.0, 0.0, p.secondPandaTowerLength])), {"refine": true}))
  const SharedMountingBores = design.feature("SharedMountingBores", () => finish(subtractTool(SecondPandaTower(), prism(sketch.SharedMountingBores_profiles, [-0.0, -0.0, p.sharedMountingBoresLength])), {"refine": true}))
  const PostFinFillets = design.feature("PostFinFillets", () => finish(copy(SharedMountingBores()), {"refine": true}))
  const PostToolClearance = design.feature("PostToolClearance", () => finish(subtractTool(PostFinFillets(), prism(sketch.PostToolClearance_profiles, [-0.0, -0.0, p.postToolClearanceLength])), {"refine": true}))
  const MountTabToolRadius = design.feature("MountTabToolRadius", () => finish(round(PostToolClearance(), p.mountTabToolRadiusRadius, sketch.MountTabToolRadius_edges), {"refine": true}))
  const InductorUpperClearance = design.feature("InductorUpperClearance", () => finish(copy(MountTabToolRadius()), {"refine": true}))
  const InductorLowerClearance = design.feature("InductorLowerClearance", () => finish(copy(InductorUpperClearance()), {"refine": true}))
  const PandaUSBClearance = design.feature("PandaUSBClearance", () => finish(subtractTool(InductorLowerClearance(), prism(sketch.PandaUSBClearance_profiles, [-0.0, -0.0, p.pandaUSBClearanceLength])), {"refine": true}))
  const DragonDiodeClearance = design.feature("DragonDiodeClearance", () => finish(subtractTool(PandaUSBClearance(), prism(sketch.DragonDiodeClearance_profiles, [0.0, 0.0, p.dragonDiodeClearanceLength])), {"refine": true}))
  const OutsideCornerRounds = design.feature("OutsideCornerRounds", () => finish(round(DragonDiodeClearance(), p.outsideCornerRoundsRadius, sketch.OutsideCornerRounds_edges), {"refine": true}))
  const FrontCornerRounds = design.feature("FrontCornerRounds", () => finish(round(OutsideCornerRounds(), p.frontCornerRoundsRadius, sketch.FrontCornerRounds_edges), {"refine": true}))
  const MountPostCornerRounds = design.feature("MountPostCornerRounds", () => finish(round(FrontCornerRounds(), p.mountPostCornerRoundsRadius, sketch.MountPostCornerRounds_edges), {"refine": true}))
  const CableEndRounds = design.feature("CableEndRounds", () => finish(round(MountPostCornerRounds(), p.cableEndRoundsRadius, sketch.CableEndRounds_edges), {"refine": true}))
  const FinEndRounds = design.feature("FinEndRounds", () => finish(round(CableEndRounds(), p.finEndRoundsRadius, sketch.FinEndRounds_edges), {"refine": true}))
  const PandaHeaderClearance = design.feature("PandaHeaderClearance", () => finish(subtractTool(FinEndRounds(), prism(sketch.PandaHeaderClearance_profiles, [-0.0, -0.0, p.pandaHeaderClearanceLength])), {"refine": true}))
  const RoundedMountPost = design.feature("RoundedMountPost", () => finish(subtractTool(PandaHeaderClearance(), prism(sketch.RoundedMountPost_profiles, [-0.0, -0.0, p.roundedMountPostLength])), {"refine": true}))
  const LowerMountPostShoulder = design.feature("LowerMountPostShoulder", () => finish(subtractTool(RoundedMountPost(), prism(sketch.LowerMountPostShoulder_profiles, [-0.0, -0.0, p.lowerMountPostShoulderLength])), {"color": [0.1411764705882353, 0.14901960784313725, 0.1607843137254902, 1.0]}))
  const selected: Record<string, () => any> = {LowerMountPostShoulder}
  if (p.part !== "assembly") return assembly({ [p.part]: selected[p.part]!() })
  return assembly({"LowerMountPostShoulder": LowerMountPostShoulder()})
}
