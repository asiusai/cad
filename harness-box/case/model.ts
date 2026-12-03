export const kind = 'assembly'
// Editable brepjs operations; solved native sketches are in profiles.ts.
import { init } from 'brepjs'
import { blackPlastic } from '../../src/materials.ts'
import { Design, assembly } from "../../src/assembly.ts"
import { box, cylinder, cone, prism, copy, compound, union, cut, commonAll, round, bevel, mirror, matrix, loft, repair, finish, translated, addTool, subtractTool } from "../../src/geometry.ts"
import * as sketch from './profiles.ts'
import { component as external_harness_box_rev_a } from "../pcb/rev-a/model.ts"

await init()

export const source = {"file": "hardware/freecad/v0-harness-box-case/v0-harness-box-case.FCStd", "sha256": "bd42299ec0e346d670e9b1aa511254428a796e1602f6d96b914c7cfd40cde6f2"}
export const nativeParts = ["HarnessBox", "Extrude11_harness_v1_case_bottom", "Chamfer2_harness_v1_case_top"]
const dimensions = {
  fillet9HarnessV1CaseBottomRadius: 0.6,
  fillet8HarnessV1CaseBottomRadius: 0.6,
  fillet6HarnessV1CaseBottomRadius: 0.4000000000000001,
  fillet5HarnessV1CaseBottomRadius: 0.4000000000000001,
  extrude2Prism1Length: -20.1,
  extrude1Prism1Length: -1.5000000000000002,
  extrude1Prism2Length: -1.5000000000000002,
  extrude1Prism3Length: -1.5000000000000002,
  split2HalfSpace001Length: 1000.0,
  split2HalfSpace001Width: 1000.0,
  split2HalfSpace001Height: 1000.0,
  extrude5Prism1Length: 1.0,
  extrude5Prism2Length: 1.0,
  extrude7Prism1Length: -6.000000000000001,
  extrude7Prism2Length: -6.000000000000001,
  extrude7Prism3Length: -6.000000000000001,
  extrude7Prism4Length: -6.000000000000001,
  extrude7Prism5Length: -6.000000000000001,
  extrude8Prism1Length: -17.56788577076845,
  extrude8EndPlaneHalfSpace1Length: 1000.0,
  extrude8EndPlaneHalfSpace1Width: 1000.0,
  extrude8EndPlaneHalfSpace1Height: 1000.0,
  extrude8Prism2Length: -17.56788577076845,
  extrude8EndPlaneHalfSpace2Length: 1000.0,
  extrude8EndPlaneHalfSpace2Width: 1000.0,
  extrude8EndPlaneHalfSpace2Height: 1000.0,
  rib1WebLength: 1.0,
  rib1BoreRadius: 1.65,
  rib1BoreHeight: 100.0,
  rib2WebLength: 1.0,
  rib2BoreRadius: 1.65,
  rib2BoreHeight: 100.0,
  extrude11Prism1Length: 0.4000000000000001,
  extrude11Prism2Length: 0.4000000000000001,
  chamfer2HarnessV1CaseTopRadius: 0.4000000000000001,
  chamfer1HarnessV1CaseTopRadius: 1.0,
  fillet6HarnessV1CaseTopRadius: 0.4000000000000001,
  split2HalfSpaceLength: 1000.0,
  split2HalfSpaceWidth: 1000.0,
  split2HalfSpaceHeight: 1000.0,
  extrude6Prism1Length: 1.0,
  extrude6Prism2Length: 1.0,
  extrude9Prism1Length: 11.661978213850318,
  extrude9EndPlaneHalfSpace1Length: 1000.0,
  extrude9EndPlaneHalfSpace1Width: 1000.0,
  extrude9EndPlaneHalfSpace1Height: 1000.0,
  extrude10Prism1Length: 12.000000000000002,
}

function construct(p = dimensions, selectedPart?: string) {
  using design = new Design()
  const HarnessBox = design.feature("HarnessBox", () => assembly({"harness-v1-case-bottom": Extrude11_harness_v1_case_bottom(), "harness-v1-case-top": Chamfer2_harness_v1_case_top(), "v0-harness-box": PCB()}))
  const Extrude11_harness_v1_case_bottom = design.feature("Extrude11_harness_v1_case_bottom", () => finish(cut(Fillet9_harness_v1_case_bottom(), Extrude11ProfilesUnion()), {"refine": true, "color": blackPlastic}))
  const Fillet9_harness_v1_case_bottom = design.feature("Fillet9_harness_v1_case_bottom", () => finish(round(Fillet8OrientationRepair(), p.fillet9HarnessV1CaseBottomRadius, sketch.Fillet9_harness_v1_case_bottom_edges, sketch.Fillet9_harness_v1_case_bottom_curves), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Fillet8OrientationRepair = design.feature("Fillet8OrientationRepair", () => finish(repair(Fillet8_harness_v1_case_bottom()), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Fillet8_harness_v1_case_bottom = design.feature("Fillet8_harness_v1_case_bottom", () => finish(round(RibTopologyNormalization(), p.fillet8HarnessV1CaseBottomRadius, sketch.Fillet8_harness_v1_case_bottom_edges, sketch.Fillet8_harness_v1_case_bottom_curves), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const RibTopologyNormalization = design.feature("RibTopologyNormalization", () => finish(repair(Rib2()), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib2 = design.feature("Rib2", () => finish(union([Rib1(), Rib2TrimmedWeb()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib1 = design.feature("Rib1", () => finish(union([Extrude8_harness_v1_case_bottom(), Rib1TrimmedWeb()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8_harness_v1_case_bottom = design.feature("Extrude8_harness_v1_case_bottom", () => finish(union([Fillet6_harness_v1_case_bottom(), Extrude8ProfilesUnion()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Fillet6_harness_v1_case_bottom = design.feature("Fillet6_harness_v1_case_bottom", () => finish(round(Fillet5_harness_v1_case_bottom(), p.fillet6HarnessV1CaseBottomRadius, sketch.Fillet6_harness_v1_case_bottom_edges, sketch.Fillet6_harness_v1_case_bottom_curves), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Fillet5_harness_v1_case_bottom = design.feature("Fillet5_harness_v1_case_bottom", () => finish(round(Extrude7_harness_v1_case_bottom(), p.fillet5HarnessV1CaseBottomRadius, sketch.Fillet5_harness_v1_case_bottom_edges, sketch.Fillet5_harness_v1_case_bottom_curves), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7_harness_v1_case_bottom = design.feature("Extrude7_harness_v1_case_bottom", () => finish(cut(Extrude5_harness_v1_case_bottom(), Extrude7ProfilesUnion()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude5_harness_v1_case_bottom = design.feature("Extrude5_harness_v1_case_bottom", () => finish(union([Split2_harness_v1_case_bottom(), Extrude5ProfilesUnion()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Split2_harness_v1_case_bottom = design.feature("Split2_harness_v1_case_bottom", () => finish(commonAll([Combine1(), Split2HalfSpace001()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Combine1 = design.feature("Combine1", () => finish(union([Extrude2Prism1(), Mirror1(), Extrude1ProfilesUnion()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude2Prism1 = design.feature("Extrude2Prism1", () => finish(prism(sketch.Extrude2Prism1_profiles, [p.extrude2Prism1Length, 0.0, 0.0]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Mirror1 = design.feature("Mirror1", () => finish(mirror(Extrude1ProfilesUnion(), [0.0, 0.0, 0.0], [1.0, 0.0, 0.0]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude1ProfilesUnion = design.feature("Extrude1ProfilesUnion", () => finish(union([Extrude1Prism1(), Extrude1Prism2(), Extrude1Prism3()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude1Prism1 = design.feature("Extrude1Prism1", () => finish(prism(sketch.Extrude1Prism1_profiles, [p.extrude1Prism1Length, 0.0, 0.0]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude1Prism2 = design.feature("Extrude1Prism2", () => finish(prism(sketch.Extrude1Prism2_profiles, [p.extrude1Prism2Length, 0.0, 0.0]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude1Prism3 = design.feature("Extrude1Prism3", () => finish(prism(sketch.Extrude1Prism3_profiles, [p.extrude1Prism3Length, 0.0, 0.0]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Split2HalfSpace001 = design.feature("Split2HalfSpace001", () => finish(box(p.split2HalfSpace001Length, p.split2HalfSpace001Width, p.split2HalfSpace001Height), {"placement": {"position": [-506.38, 507.701666666667, -1.229333333332939], "quaternion": [1.0, 0.0, 0.0, 0.0]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude5ProfilesUnion = design.feature("Extrude5ProfilesUnion", () => finish(union([Extrude5Prism1(), Extrude5Prism2()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude5Prism1 = design.feature("Extrude5Prism1", () => finish(prism(sketch.Extrude5Prism1_profiles, [0.0, 0.0, p.extrude5Prism1Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude5Prism2 = design.feature("Extrude5Prism2", () => finish(prism(sketch.Extrude5Prism2_profiles, [0.0, 0.0, p.extrude5Prism2Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7ProfilesUnion = design.feature("Extrude7ProfilesUnion", () => finish(union([Extrude7Prism1(), Extrude7Prism2(), Extrude7Prism3(), Extrude7Prism4(), Extrude7Prism5()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7Prism1 = design.feature("Extrude7Prism1", () => finish(prism(sketch.Extrude7Prism1_profiles, [-0.0, p.extrude7Prism1Length, 1.2000000000000002e-15]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7Prism2 = design.feature("Extrude7Prism2", () => finish(prism(sketch.Extrude7Prism2_profiles, [-0.0, p.extrude7Prism2Length, 1.2000000000000002e-15]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7Prism3 = design.feature("Extrude7Prism3", () => finish(prism(sketch.Extrude7Prism3_profiles, [-0.0, p.extrude7Prism3Length, 1.2000000000000002e-15]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7Prism4 = design.feature("Extrude7Prism4", () => finish(prism(sketch.Extrude7Prism4_profiles, [-0.0, p.extrude7Prism4Length, 1.2000000000000002e-15]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7Prism5 = design.feature("Extrude7Prism5", () => finish(prism(sketch.Extrude7Prism5_profiles, [-0.0, p.extrude7Prism5Length, 1.2000000000000002e-15]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8ProfilesUnion = design.feature("Extrude8ProfilesUnion", () => finish(union([Extrude8ToFace1(), Extrude8ToFace2()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8ToFace1 = design.feature("Extrude8ToFace1", () => finish(commonAll([Extrude8Prism1(), Extrude8EndPlaneHalfSpace1()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8Prism1 = design.feature("Extrude8Prism1", () => finish(prism(sketch.Extrude8Prism1_profiles, [0.0, 0.0, p.extrude8Prism1Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8EndPlaneHalfSpace1 = design.feature("Extrude8EndPlaneHalfSpace1", () => finish(box(p.extrude8EndPlaneHalfSpace1Length, p.extrude8EndPlaneHalfSpace1Width, p.extrude8EndPlaneHalfSpace1Height), {"placement": {"position": [-500.0, -502.0108971073489, -7.56788577076845], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8ToFace2 = design.feature("Extrude8ToFace2", () => finish(commonAll([Extrude8Prism2(), Extrude8EndPlaneHalfSpace2()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8Prism2 = design.feature("Extrude8Prism2", () => finish(prism(sketch.Extrude8Prism2_profiles, [0.0, 0.0, p.extrude8Prism2Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude8EndPlaneHalfSpace2 = design.feature("Extrude8EndPlaneHalfSpace2", () => finish(box(p.extrude8EndPlaneHalfSpace2Length, p.extrude8EndPlaneHalfSpace2Width, p.extrude8EndPlaneHalfSpace2Height), {"placement": {"position": [-500.0, -502.0108971073489, -7.56788577076845], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib1TrimmedWeb = design.feature("Rib1TrimmedWeb", () => finish(cut(Rib1Web(), Rib1Bore()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib1Web = design.feature("Rib1Web", () => finish(prism(sketch.Rib1Web_profiles, [p.rib1WebLength, 0.0, 2e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib1Bore = design.feature("Rib1Bore", () => finish(cylinder(p.rib1BoreRadius, p.rib1BoreHeight), {"placement": {"position": [-1.6, 2.7, 50.0], "quaternion": [0.0, 1.0, 0.0, 0.0]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib2TrimmedWeb = design.feature("Rib2TrimmedWeb", () => finish(cut(Rib2Web(), Rib2Bore()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib2Web = design.feature("Rib2Web", () => finish(prism(sketch.Rib2Web_profiles, [0.0, p.rib2WebLength, 2e-16]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Rib2Bore = design.feature("Rib2Bore", () => finish(cylinder(p.rib2BoreRadius, p.rib2BoreHeight), {"placement": {"position": [-1.6, 2.7, 50.0], "quaternion": [0.0, 1.0, 0.0, 0.0]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude11ProfilesUnion = design.feature("Extrude11ProfilesUnion", () => finish(union([Extrude11Prism1(), Extrude11Prism2()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude11Prism1 = design.feature("Extrude11Prism1", () => finish(prism(sketch.Extrude11Prism1_profiles, [-0.0, -0.0, p.extrude11Prism1Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude11Prism2 = design.feature("Extrude11Prism2", () => finish(prism(sketch.Extrude11Prism2_profiles, [-0.0, -0.0, p.extrude11Prism2Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Chamfer2_harness_v1_case_top = design.feature("Chamfer2_harness_v1_case_top", () => finish(bevel(Chamfer1_harness_v1_case_top(), p.chamfer2HarnessV1CaseTopRadius, sketch.Chamfer2_harness_v1_case_top_edges, sketch.Chamfer2_harness_v1_case_top_curves), {"color": blackPlastic}))
  const Chamfer1_harness_v1_case_top = design.feature("Chamfer1_harness_v1_case_top", () => finish(bevel(Extrude10_harness_v1_case_top(), p.chamfer1HarnessV1CaseTopRadius, sketch.Chamfer1_harness_v1_case_top_edges, sketch.Chamfer1_harness_v1_case_top_curves), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude10_harness_v1_case_top = design.feature("Extrude10_harness_v1_case_top", () => finish(cut(Extrude9_harness_v1_case_top(), Extrude10Prism1()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude9_harness_v1_case_top = design.feature("Extrude9_harness_v1_case_top", () => finish(union([Fillet6_harness_v1_case_top(), Extrude9ToFace1()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Fillet6_harness_v1_case_top = design.feature("Fillet6_harness_v1_case_top", () => finish(round(Extrude7_harness_v1_case_top(), p.fillet6HarnessV1CaseTopRadius, sketch.Fillet6_harness_v1_case_top_edges, sketch.Fillet6_harness_v1_case_top_curves), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude7_harness_v1_case_top = design.feature("Extrude7_harness_v1_case_top", () => finish(cut(Extrude6_harness_v1_case_top(), Extrude7ProfilesUnion()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude6_harness_v1_case_top = design.feature("Extrude6_harness_v1_case_top", () => finish(cut(Split2_harness_v1_case_top(), Extrude6ProfilesUnion()), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Split2_harness_v1_case_top = design.feature("Split2_harness_v1_case_top", () => finish(commonAll([Combine1(), Split2HalfSpace()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Split2HalfSpace = design.feature("Split2HalfSpace", () => finish(box(p.split2HalfSpaceLength, p.split2HalfSpaceWidth, p.split2HalfSpaceHeight), {"placement": {"position": [-506.38, -492.298333333333, -1.229333333333], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude6ProfilesUnion = design.feature("Extrude6ProfilesUnion", () => finish(union([Extrude6Prism1(), Extrude6Prism2()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude6Prism1 = design.feature("Extrude6Prism1", () => finish(prism(sketch.Extrude6Prism1_profiles, [0.0, 0.0, p.extrude6Prism1Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude6Prism2 = design.feature("Extrude6Prism2", () => finish(prism(sketch.Extrude6Prism2_profiles, [0.0, 0.0, p.extrude6Prism2Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude9ToFace1 = design.feature("Extrude9ToFace1", () => finish(commonAll([Extrude9Prism1(), Extrude9EndPlaneHalfSpace1()]), {"refine": true, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude9Prism1 = design.feature("Extrude9Prism1", () => finish(prism(sketch.Extrude9Prism1_profiles, [0.0, 0.0, p.extrude9Prism1Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude9EndPlaneHalfSpace1 = design.feature("Extrude9EndPlaneHalfSpace1", () => finish(box(p.extrude9EndPlaneHalfSpace1Length, p.extrude9EndPlaneHalfSpace1Width, p.extrude9EndPlaneHalfSpace1Height), {"placement": {"position": [-499.99999999999994, 511.34801938542864, 3.165909169768829], "quaternion": [0.9999999998639628, 0.0, 0.0, 1.6494680174743895e-05]}, "color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const Extrude10Prism1 = design.feature("Extrude10Prism1", () => finish(prism(sketch.Extrude10Prism1_profiles, [0.0, 0.0, p.extrude10Prism1Length]), {"color": [0.4470588235294118, 0.4745098039215686, 0.5019607843137255, 1.0]}))
  const PCB = design.feature("PCB", () => copy(v0_harness_box_PCB()))
  const v0_harness_box_PCB = design.feature("v0_harness_box_PCB", () => external_harness_box_rev_a("PCB"))
  const selected: Record<string, () => any> = {HarnessBox, Extrude11_harness_v1_case_bottom, Chamfer2_harness_v1_case_top}
  if (selectedPart) {
    if (!selected[selectedPart]) throw Error("Unknown part: " + selectedPart)
    return assembly({ [selectedPart]: selected[selectedPart]!() })
  }
  return assembly({"v0-harness-box-case": HarnessBox()})
}

export default function build() { return construct(dimensions) }
export function part(name: string) { return construct(dimensions, name) }
