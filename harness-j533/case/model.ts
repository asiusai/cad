export const kind = 'assembly'
// Editable brepjs operations; solved native sketches are in profiles.ts.
import { init } from 'brepjs'
import { blackPlastic } from '../../src/materials.ts'
import { Design, assembly } from "../../src/assembly.ts"
import { box, cylinder, cone, prism, copy, compound, union, cut, commonAll, round, bevel, mirror, matrix, loft, repair, finish, translated, addTool, subtractTool } from "../../src/geometry.ts"
import * as sketch from './profiles.ts'
import { component as external_harness_j533 } from "../pcb/rev-a/model.ts"

await init()

export const source = {"file": "hardware/freecad/v0-j533-case/v0-j533-case.FCStd", "sha256": "f9c28a14d59dbc97e9b8bad2e270b0e2c4ec52f2c463bd53d06eed2b095190b6"}
export const nativeParts = ["TopShell", "BottomShell", "Latch", "HarnessPCB", "SocketJig"]
const dimensions = {
  f20Radius: 0.6,
  f4Length: 27.0,
  f4Width: 44.0,
  f4Height: 17.55,
  f5Length: 31.4,
  f5Width: 39.6,
  f5Height: 17.55,
  f6Radius: 2.2,
  f6Height: 17.55,
  f7Radius: 2.2,
  f7Height: 17.55,
  f8Radius: 2.2,
  f8Height: 17.55,
  f9Radius: 2.2,
  f9Height: 17.55,
  f11Length: 15.415000000000001,
  f11Width: 31.1,
  f11Height: 17.55,
  f12Length: 17.815,
  f12Width: 28.700000000000003,
  f12Height: 17.55,
  f13Radius: 1.2,
  f13Height: 17.55,
  f14Radius: 1.2,
  f14Height: 17.55,
  f15Radius: 1.2,
  f15Height: 17.55,
  f16Radius: 1.2,
  f16Height: 17.55,
  f3Radius: 0.8,
  f2Length: 22.64,
  f29Radius: 0.4,
  f21Length: 33.230000000000004,
  f21Width: 46.0,
  f21Height: 2.0,
  f22Length: 38.63,
  f22Width: 40.6,
  f22Height: 2.0,
  f23Radius: 2.7,
  f23Height: 2.0,
  f24Radius: 2.7,
  f24Height: 2.0,
  f25Radius: 2.7,
  f25Height: 2.0,
  f26Radius: 2.7,
  f26Height: 2.0,
  f31Length: 26.099999999999998,
  f31Width: 36.7,
  f31Height: 16.05,
  f32Length: 27.7,
  f32Width: 35.1,
  f32Height: 16.05,
  f33Radius: 0.8,
  f33Height: 16.05,
  f34Radius: 0.8,
  f34Height: 16.05,
  f35Radius: 0.8,
  f35Height: 16.05,
  f36Radius: 0.8,
  f36Height: 16.05,
  f39Radius: 2.45,
  f39Height: 2.1899999999999995,
  f40Radius: 2.45,
  f40Height: 2.1899999999999995,
  f41Radius: 2.45,
  f41Height: 2.1899999999999995,
  f42Length: 1.2,
  f42Width: 1.2,
  f42Height: 1.1,
  f43Length: 1.2,
  f43Width: 1.2,
  f43Height: 1.1,
  f44Length: 1.2,
  f44Width: 1.2,
  f44Height: 1.1,
  f45Length: 1.2,
  f45Width: 1.2,
  f45Height: 1.1,
  f46Length: 17.815,
  f46Width: 31.1,
  f46Height: 13.000000000000002,
  f49Length: 13.200000000000001,
  f50Length: 11.8,
  f50Width: 10.1,
  f50Height: 5.6,
  f51Length: 9.165000000000001,
  f51Width: 19.6,
  f51Height: 7.1,
  f53Length: 7.575,
  f55Length: 7.575,
  f56Radius: 0.85,
  f56Height: 5.1,
  f57Radius: 0.85,
  f57Height: 5.1,
  f58Radius: 0.85,
  f58Height: 5.1,
  f59Length: 1.4,
  f59Width: 1.4,
  f59Height: 1.4,
  f60Length: 1.4,
  f60Width: 1.4,
  f60Height: 1.4,
  f61Length: 1.4,
  f61Width: 1.4,
  f61Height: 1.4,
  f62Length: 1.4,
  f62Width: 1.4,
  f62Height: 1.4,
  f63Length: 1.0,
  f63Width: 1.3,
  f63Height: 1.15,
  f64Length: 1.0,
  f64Width: 1.3,
  f64Height: 1.15,
  f67Length: 1.5700000000000003,
  f67Width: 1.25,
  f67Height: 0.8,
  f68Length: 1.5700000000000003,
  f68Width: 1.25,
  f68Height: 0.8,
  f70Length: 1.25,
  f72Length: 1.25,
  f74Length: 15.5,
  f74Width: 28.5,
  f74Height: 0.5,
  f75Length: 8.0,
  f75Width: 26.0,
  f75Height: 1.0,
  f86Radius: 0.6,
  f78Length: 33.230000000000004,
  f78Width: 46.0,
  f78Height: 3.089999999999999,
  f79Length: 38.63,
  f79Width: 40.6,
  f79Height: 3.089999999999999,
  f80Radius: 2.7,
  f80Height: 3.089999999999999,
  f81Radius: 2.7,
  f81Height: 3.089999999999999,
  f82Radius: 2.7,
  f82Height: 3.089999999999999,
  f83Radius: 2.7,
  f83Height: 3.089999999999999,
  f87Length: 26.099999999999998,
  f87Width: 36.7,
  f87Height: 2.189999999999999,
  f88Length: 27.7,
  f88Width: 35.1,
  f88Height: 2.189999999999999,
  f89Radius: 0.8,
  f89Height: 2.189999999999999,
  f90Radius: 0.8,
  f90Height: 2.189999999999999,
  f91Radius: 0.8,
  f91Height: 2.189999999999999,
  f92Radius: 0.8,
  f92Height: 2.189999999999999,
  f97Radius: 0.25,
  f96Length: 12.360000000000003,
  f98Length: 19.2,
  f98Width: 0.9,
  f98Height: 2.8,
  f99Length: 19.2,
  f99Width: 0.9,
  f99Height: 2.8,
  f100Length: 4.5,
  f100Width: 1.65,
  f100Height: 0.9,
  f101Length: 4.5,
  f101Width: 1.65,
  f101Height: 0.9,
  f102Length: 1.25,
  f102Width: 1.2,
  f102Height: 0.9,
  f103Length: 0.8,
  f103Width: 1.2,
  f103Height: 0.9,
  f104Length: 1.25,
  f104Width: 3.0,
  f104Height: 0.4,
  f105Length: 0.8,
  f105Width: 3.0,
  f105Height: 0.4,
  f106Length: 1.2,
  f106Width: 3.7,
  f106Height: 3.0,
  f107Radius: 1.05,
  f107Height: 2.0,
  f108Length: 1.2,
  f108Width: 1.2,
  f108Height: 3.289999999999999,
  f109Length: 1.2,
  f109Width: 1.2,
  f109Height: 3.289999999999999,
  f110Length: 1.2,
  f110Width: 1.2,
  f110Height: 3.289999999999999,
  f111Length: 1.2,
  f111Width: 1.2,
  f111Height: 3.289999999999999,
  f113Length: 5.35,
  f113Width: 26.11,
  f113Height: 17.0,
  f114Length: 5.4,
  f114Width: 8.9,
  f114Height: 12.3,
  f115Length: 6.6,
  f115Width: 26.11,
  f115Height: 12.3,
  f116Length: 9.165000000000001,
  f116Width: 19.6,
  f116Height: 7.1,
  f117Radius: 2.6,
  f117Height: 2.189999999999999,
  f118Radius: 1.1,
  f118Height: 3.289999999999999,
  f119Radius1: 2.0,
  f119Radius2: 1.1,
  f119Height: 0.8999999999999999,
  f120Radius: 2.6,
  f120Height: 2.189999999999999,
  f121Radius: 1.1,
  f121Height: 3.289999999999999,
  f122Radius1: 2.0,
  f122Radius2: 1.1,
  f122Height: 0.8999999999999999,
  f123Radius: 2.6,
  f123Height: 2.189999999999999,
  f124Radius: 1.1,
  f124Height: 3.289999999999999,
  f125Radius1: 2.0,
  f125Radius2: 1.1,
  f125Height: 0.8999999999999999,
  f137Length: 25.814999999999998,
  f137Width: 19.0,
  f137Height: 1.6,
  f128Length: 4.6,
  f128Width: 19.0,
  f128Height: 3.2,
  f129Length: 6.6,
  f129Width: 17.0,
  f129Height: 3.2,
  f130Radius: 1.0,
  f130Height: 3.2,
  f131Radius: 1.0,
  f131Height: 3.2,
  f132Radius: 1.0,
  f132Height: 3.2,
  f133Radius: 1.0,
  f133Height: 3.2,
  f135Length: 2.0,
  f135Width: 19.2,
  f135Height: 0.6,
  f138Length: 0.5,
  f138Width: 1.2,
  f138Height: 1.1,
  f139Length: 1.2,
  f139Width: 3.7,
  f139Height: 2.65,
  f141Length: 8.0,
  f142Radius: 1.05,
  f142Height: 2.0,
  f144Length: 9.5,
  f144Width: 4.4,
  f144Height: 3.4,
  f147Length: 6.4,
  f147Width: 27.5,
  f147Height: 7.7,
  f148Length: 4.0,
  f148Width: 27.0,
  f148Height: 7.9,
}

function construct(p = dimensions, selectedPart?: string) {
  using design = new Design()
  const TopShell = design.feature("TopShell", () => finish(compound([F77()]), { color: blackPlastic }))
  const F77 = design.feature("F77", () => finish(union([F73(), F76()]), {"refine": true, "color": [0.14901960784313725, 0.16862745098039217, 0.18823529411764706, 1.0]}))
  const F73 = design.feature("F73", () => finish(union([F65(), F67(), F68(), F70(), F72()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F65 = design.feature("F65", () => finish(cut(F47(), F66()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F47 = design.feature("F47", () => finish(union([F38(), F39(), F40(), F41(), F42(), F43(), F44(), F45(), F46()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F38 = design.feature("F38", () => finish(cut(F30(), F37()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F30 = design.feature("F30", () => finish(union([F20(), F29()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F20 = design.feature("F20", () => finish(bevel(F19(), p.f20Radius, sketch.F20_edges), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F19 = design.feature("F19", () => finish(cut(F18(), F3()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F18 = design.feature("F18", () => finish(union([F10(), F17()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F10 = design.feature("F10", () => finish(union([F4(), F5(), F6(), F7(), F8(), F9()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F4 = design.feature("F4", () => finish(box(p.f4Length, p.f4Width, p.f4Height), {"placement": {"position": [0.0, -42.685, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F5 = design.feature("F5", () => finish(box(p.f5Length, p.f5Width, p.f5Height), {"placement": {"position": [-2.2, -40.485, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F6 = design.feature("F6", () => finish(cylinder(p.f6Radius, p.f6Height), {"placement": {"position": [0.0, -0.885, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F7 = design.feature("F7", () => finish(cylinder(p.f7Radius, p.f7Height), {"placement": {"position": [27.0, -0.885, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F8 = design.feature("F8", () => finish(cylinder(p.f8Radius, p.f8Height), {"placement": {"position": [27.0, -40.485, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F9 = design.feature("F9", () => finish(cylinder(p.f9Radius, p.f9Height), {"placement": {"position": [0.0, -40.485, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F17 = design.feature("F17", () => finish(union([F11(), F12(), F13(), F14(), F15(), F16()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F11 = design.feature("F11", () => finish(box(p.f11Length, p.f11Width, p.f11Height), {"placement": {"position": [-4.615000000000001, -38.15, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F12 = design.feature("F12", () => finish(box(p.f12Length, p.f12Width, p.f12Height), {"placement": {"position": [-5.815000000000001, -36.95, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F13 = design.feature("F13", () => finish(cylinder(p.f13Radius, p.f13Height), {"placement": {"position": [-4.615000000000001, -8.25, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F14 = design.feature("F14", () => finish(cylinder(p.f14Radius, p.f14Height), {"placement": {"position": [10.8, -8.25, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F15 = design.feature("F15", () => finish(cylinder(p.f15Radius, p.f15Height), {"placement": {"position": [10.8, -36.949999999999996, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F16 = design.feature("F16", () => finish(cylinder(p.f16Radius, p.f16Height), {"placement": {"position": [-4.615000000000001, -36.949999999999996, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F3 = design.feature("F3", () => finish(round(F2(), p.f3Radius, sketch.F3_edges), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F2 = design.feature("F2", () => finish(prism(sketch.F2_profiles, [0.0, 0.0, p.f2Length]), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F29 = design.feature("F29", () => finish(bevel(F28(), p.f29Radius, sketch.F29_edges), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F28 = design.feature("F28", () => finish(cut(F27(), F3()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F27 = design.feature("F27", () => finish(union([F21(), F22(), F23(), F24(), F25(), F26()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F21 = design.feature("F21", () => finish(box(p.f21Length, p.f21Width, p.f21Height), {"placement": {"position": [-3.115000000000001, -42.685, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F22 = design.feature("F22", () => finish(box(p.f22Length, p.f22Width, p.f22Height), {"placement": {"position": [-5.815000000000001, -39.985, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F23 = design.feature("F23", () => finish(cylinder(p.f23Radius, p.f23Height), {"placement": {"position": [-3.115000000000001, 0.615, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F24 = design.feature("F24", () => finish(cylinder(p.f24Radius, p.f24Height), {"placement": {"position": [30.115, 0.615, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F25 = design.feature("F25", () => finish(cylinder(p.f25Radius, p.f25Height), {"placement": {"position": [30.115, -39.985, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F26 = design.feature("F26", () => finish(cylinder(p.f26Radius, p.f26Height), {"placement": {"position": [-3.115000000000001, -39.985, -1.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F37 = design.feature("F37", () => finish(union([F31(), F32(), F33(), F34(), F35(), F36()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F31 = design.feature("F31", () => finish(box(p.f31Length, p.f31Width, p.f31Height), {"placement": {"position": [0.45, -36.35, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F32 = design.feature("F32", () => finish(box(p.f32Length, p.f32Width, p.f32Height), {"placement": {"position": [-0.35, -35.550000000000004, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F33 = design.feature("F33", () => finish(cylinder(p.f33Radius, p.f33Height), {"placement": {"position": [0.45, -0.45, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F34 = design.feature("F34", () => finish(cylinder(p.f34Radius, p.f34Height), {"placement": {"position": [26.549999999999997, -0.45, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F35 = design.feature("F35", () => finish(cylinder(p.f35Radius, p.f35Height), {"placement": {"position": [26.549999999999997, -35.550000000000004, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F36 = design.feature("F36", () => finish(cylinder(p.f36Radius, p.f36Height), {"placement": {"position": [0.45, -35.550000000000004, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F39 = design.feature("F39", () => finish(cylinder(p.f39Radius, p.f39Height), {"placement": {"position": [-3.2, -0.0, -2.989999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F40 = design.feature("F40", () => finish(cylinder(p.f40Radius, p.f40Height), {"placement": {"position": [-3.2, -39.0, -2.989999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F41 = design.feature("F41", () => finish(cylinder(p.f41Radius, p.f41Height), {"placement": {"position": [30.2, -39.0, -2.989999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F42 = design.feature("F42", () => finish(box(p.f42Length, p.f42Width, p.f42Height), {"placement": {"position": [-0.6, -9.2, 1.9], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F43 = design.feature("F43", () => finish(box(p.f43Length, p.f43Width, p.f43Height), {"placement": {"position": [-0.6, -35.2, 1.9], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F44 = design.feature("F44", () => finish(box(p.f44Length, p.f44Width, p.f44Height), {"placement": {"position": [26.4, -9.2, 1.9], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F45 = design.feature("F45", () => finish(box(p.f45Length, p.f45Width, p.f45Height), {"placement": {"position": [26.4, -35.2, 1.9], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F46 = design.feature("F46", () => finish(box(p.f46Length, p.f46Width, p.f46Height), {"placement": {"position": [-5.815000000000001, -38.15, 3.35], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F66 = design.feature("F66", () => finish(union([F49(), F50(), F51(), F53(), F55(), F56(), F57(), F58(), F59(), F60(), F61(), F62(), F63(), F64()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F49 = design.feature("F49", () => finish(prism(sketch.F49_profiles, [0.0, 0.0, p.f49Length]), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F50 = design.feature("F50", () => finish(box(p.f50Length, p.f50Width, p.f50Height), {"placement": {"position": [14.6, -4.1, 1.15], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F51 = design.feature("F51", () => finish(box(p.f51Length, p.f51Width, p.f51Height), {"placement": {"position": [-9.415000000000001, -32.400000000000006, -3.9], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F53 = design.feature("F53", () => finish(prism(sketch.F53_profiles, [0.0, 0.0, p.f53Length]), {"placement": {"position": [0.0, -10.450000000000003, 0.0], "quaternion": [0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F55 = design.feature("F55", () => finish(prism(sketch.F55_profiles, [0.0, 0.0, p.f55Length]), {"placement": {"position": [0.0, -27.175, 0.0], "quaternion": [0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F56 = design.feature("F56", () => finish(cylinder(p.f56Radius, p.f56Height), {"placement": {"position": [-3.2, -0.0, -2.999999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F57 = design.feature("F57", () => finish(cylinder(p.f57Radius, p.f57Height), {"placement": {"position": [-3.2, -39.0, -2.999999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F58 = design.feature("F58", () => finish(cylinder(p.f58Radius, p.f58Height), {"placement": {"position": [30.2, -39.0, -2.999999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F59 = design.feature("F59", () => finish(box(p.f59Length, p.f59Width, p.f59Height), {"placement": {"position": [-0.7, -9.3, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F60 = design.feature("F60", () => finish(box(p.f60Length, p.f60Width, p.f60Height), {"placement": {"position": [-0.7, -35.3, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F61 = design.feature("F61", () => finish(box(p.f61Length, p.f61Width, p.f61Height), {"placement": {"position": [26.3, -9.3, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F62 = design.feature("F62", () => finish(box(p.f62Length, p.f62Width, p.f62Height), {"placement": {"position": [26.3, -35.3, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F63 = design.feature("F63", () => finish(box(p.f63Length, p.f63Width, p.f63Height), {"placement": {"position": [-1.25, -13.000000000000002, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F64 = design.feature("F64", () => finish(box(p.f64Length, p.f64Width, p.f64Height), {"placement": {"position": [-1.25, -33.8, -1.3], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F67 = design.feature("F67", () => finish(box(p.f67Length, p.f67Width, p.f67Height), {"placement": {"position": [-4.4, -19.275000000000002, 12.850000000000001], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F68 = design.feature("F68", () => finish(box(p.f68Length, p.f68Width, p.f68Height), {"placement": {"position": [-4.4, -27.175, 12.850000000000001], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F70 = design.feature("F70", () => finish(prism(sketch.F70_profiles, [0.0, 0.0, p.f70Length]), {"placement": {"position": [0.0, -18.025000000000002, 0.0], "quaternion": [0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F72 = design.feature("F72", () => finish(prism(sketch.F72_profiles, [0.0, 0.0, p.f72Length]), {"placement": {"position": [0.0, -25.925, 0.0], "quaternion": [0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F76 = design.feature("F76", () => finish(cut(F74(), F75()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F74 = design.feature("F74", () => finish(box(p.f74Length, p.f74Width, p.f74Height), {"placement": {"position": [-4.600000000000001, -36.85, 2.85], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F75 = design.feature("F75", () => finish(box(p.f75Length, p.f75Width, p.f75Height), {"placement": {"position": [1.0, -35.6, 2.7], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const BottomShell = design.feature("BottomShell", () => finish(compound([F126()]), { color: blackPlastic }))
  const F126 = design.feature("F126", () => finish(cut(F112(), F127()), {"refine": true, "color": [0.14901960784313725, 0.16862745098039217, 0.18823529411764706, 1.0]}))
  const F112 = design.feature("F112", () => finish(union([F94(), F97(), F98(), F99(), F100(), F101(), F102(), F103(), F104(), F105(), F106(), F107(), F108(), F109(), F110(), F111()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F94 = design.feature("F94", () => finish(cut(F86(), F93()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F86 = design.feature("F86", () => finish(bevel(F85(), p.f86Radius, sketch.F86_edges), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F85 = design.feature("F85", () => finish(cut(F84(), F3()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F84 = design.feature("F84", () => finish(union([F78(), F79(), F80(), F81(), F82(), F83()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F78 = design.feature("F78", () => finish(box(p.f78Length, p.f78Width, p.f78Height), {"placement": {"position": [-3.115000000000001, -42.685, -4.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F79 = design.feature("F79", () => finish(box(p.f79Length, p.f79Width, p.f79Height), {"placement": {"position": [-5.815000000000001, -39.985, -4.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F80 = design.feature("F80", () => finish(cylinder(p.f80Radius, p.f80Height), {"placement": {"position": [-3.115000000000001, 0.615, -4.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F81 = design.feature("F81", () => finish(cylinder(p.f81Radius, p.f81Height), {"placement": {"position": [30.115, 0.615, -4.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F82 = design.feature("F82", () => finish(cylinder(p.f82Radius, p.f82Height), {"placement": {"position": [30.115, -39.985, -4.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F83 = design.feature("F83", () => finish(cylinder(p.f83Radius, p.f83Height), {"placement": {"position": [-3.115000000000001, -39.985, -4.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F93 = design.feature("F93", () => finish(union([F87(), F88(), F89(), F90(), F91(), F92()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F87 = design.feature("F87", () => finish(box(p.f87Length, p.f87Width, p.f87Height), {"placement": {"position": [0.45, -36.35, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F88 = design.feature("F88", () => finish(box(p.f88Length, p.f88Width, p.f88Height), {"placement": {"position": [-0.35, -35.550000000000004, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F89 = design.feature("F89", () => finish(cylinder(p.f89Radius, p.f89Height), {"placement": {"position": [0.45, -0.45, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F90 = design.feature("F90", () => finish(cylinder(p.f90Radius, p.f90Height), {"placement": {"position": [26.549999999999997, -0.45, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F91 = design.feature("F91", () => finish(cylinder(p.f91Radius, p.f91Height), {"placement": {"position": [26.549999999999997, -35.550000000000004, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F92 = design.feature("F92", () => finish(cylinder(p.f92Radius, p.f92Height), {"placement": {"position": [0.45, -35.550000000000004, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F97 = design.feature("F97", () => finish(bevel(F96(), p.f97Radius, sketch.F97_edges), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F96 = design.feature("F96", () => finish(prism(sketch.F96_profiles, [0.0, 0.0, p.f96Length]), {"color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F98 = design.feature("F98", () => finish(box(p.f98Length, p.f98Width, p.f98Height), {"placement": {"position": [-1.1, -12.700000000000001, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F99 = design.feature("F99", () => finish(box(p.f99Length, p.f99Width, p.f99Height), {"placement": {"position": [-1.1, -33.5, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F100 = design.feature("F100", () => finish(box(p.f100Length, p.f100Width, p.f100Height), {"placement": {"position": [0.5, -13.450000000000001, -1.189999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F101 = design.feature("F101", () => finish(box(p.f101Length, p.f101Width, p.f101Height), {"placement": {"position": [0.5, -33.5, -1.189999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F102 = design.feature("F102", () => finish(box(p.f102Length, p.f102Width, p.f102Height), {"placement": {"position": [-0.95, -14.8, -1.189999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F103 = design.feature("F103", () => finish(box(p.f103Length, p.f103Width, p.f103Height), {"placement": {"position": [2.6, -14.8, -1.189999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F104 = design.feature("F104", () => finish(box(p.f104Length, p.f104Width, p.f104Height), {"placement": {"position": [-0.95, -14.8, -0.689999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F105 = design.feature("F105", () => finish(box(p.f105Length, p.f105Width, p.f105Height), {"placement": {"position": [2.6, -14.8, -0.689999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F106 = design.feature("F106", () => finish(box(p.f106Length, p.f106Width, p.f106Height), {"placement": {"position": [12.8, -24.45, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F107 = design.feature("F107", () => finish(cylinder(p.f107Radius, p.f107Height), {"placement": {"position": [12.8, -22.6, -1.65], "quaternion": [0.0, -0.7071067811865475, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F108 = design.feature("F108", () => finish(box(p.f108Length, p.f108Width, p.f108Height), {"placement": {"position": [-0.6, -9.2, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F109 = design.feature("F109", () => finish(box(p.f109Length, p.f109Width, p.f109Height), {"placement": {"position": [-0.6, -35.2, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F110 = design.feature("F110", () => finish(box(p.f110Length, p.f110Width, p.f110Height), {"placement": {"position": [26.4, -9.2, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F111 = design.feature("F111", () => finish(box(p.f111Length, p.f111Width, p.f111Height), {"placement": {"position": [26.4, -35.2, -3.289999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F127 = design.feature("F127", () => finish(union([F113(), F114(), F115(), F116(), F117(), F118(), F119(), F120(), F121(), F122(), F123(), F124(), F125()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F113 = design.feature("F113", () => finish(box(p.f113Length, p.f113Width, p.f113Height), {"placement": {"position": [19.325, -35.655, -16.450000000000003], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F114 = design.feature("F114", () => finish(box(p.f114Length, p.f114Width, p.f114Height), {"placement": {"position": [14.0, -27.050000000000004, -12.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F115 = design.feature("F115", () => finish(box(p.f115Length, p.f115Width, p.f115Height), {"placement": {"position": [18.7, -35.655, -12.2], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F116 = design.feature("F116", () => finish(box(p.f116Length, p.f116Width, p.f116Height), {"placement": {"position": [-9.415000000000001, -32.400000000000006, -3.9], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F117 = design.feature("F117", () => finish(cylinder(p.f117Radius, p.f117Height), {"placement": {"position": [-3.2, -0.0, -3.279999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F118 = design.feature("F118", () => finish(cylinder(p.f118Radius, p.f118Height), {"placement": {"position": [-3.2, -0.0, -4.389999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F119 = design.feature("F119", () => finish(cone(p.f119Radius1, p.f119Radius2, p.f119Height), {"placement": {"position": [-3.2, -0.0, -4.299999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F120 = design.feature("F120", () => finish(cylinder(p.f120Radius, p.f120Height), {"placement": {"position": [-3.2, -39.0, -3.279999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F121 = design.feature("F121", () => finish(cylinder(p.f121Radius, p.f121Height), {"placement": {"position": [-3.2, -39.0, -4.389999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F122 = design.feature("F122", () => finish(cone(p.f122Radius1, p.f122Radius2, p.f122Height), {"placement": {"position": [-3.2, -39.0, -4.299999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F123 = design.feature("F123", () => finish(cylinder(p.f123Radius, p.f123Height), {"placement": {"position": [30.2, -39.0, -3.279999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F124 = design.feature("F124", () => finish(cylinder(p.f124Radius, p.f124Height), {"placement": {"position": [30.2, -39.0, -4.389999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F125 = design.feature("F125", () => finish(cone(p.f125Radius1, p.f125Radius2, p.f125Height), {"placement": {"position": [30.2, -39.0, -4.299999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const Latch = design.feature("Latch", () => finish(compound([F146()]), { color: blackPlastic }))
  const F146 = design.feature("F146", () => finish(union([F145(), F142()]), {"refine": true, "color": [0.14901960784313725, 0.16862745098039217, 0.18823529411764706, 1.0]}))
  const F145 = design.feature("F145", () => finish(cut(F143(), F144()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F143 = design.feature("F143", () => finish(union([F137(), F136(), F138(), F139(), F141(), F142()]), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F137 = design.feature("F137", () => finish(box(p.f137Length, p.f137Width, p.f137Height), {"placement": {"position": [-7.415000000000001, -32.1, -3.039999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F136 = design.feature("F136", () => finish(cut(F134(), F135()), {"refine": true, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F134 = design.feature("F134", () => finish(union([F128(), F129(), F130(), F131(), F132(), F133()]), {"refine": true, "placement": {"position": [-8.415000000000001, -13.100000000000001, 2.95], "quaternion": [0.0, 0.7071067811865475, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F128 = design.feature("F128", () => finish(box(p.f128Length, p.f128Width, p.f128Height), {"placement": {"position": [1.0, -19.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F129 = design.feature("F129", () => finish(box(p.f129Length, p.f129Width, p.f129Height), {"placement": {"position": [0.0, -18.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F130 = design.feature("F130", () => finish(cylinder(p.f130Radius, p.f130Height), {"placement": {"position": [1.0, -1.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F131 = design.feature("F131", () => finish(cylinder(p.f131Radius, p.f131Height), {"placement": {"position": [5.6, -1.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F132 = design.feature("F132", () => finish(cylinder(p.f132Radius, p.f132Height), {"placement": {"position": [5.6, -18.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F133 = design.feature("F133", () => finish(cylinder(p.f133Radius, p.f133Height), {"placement": {"position": [1.0, -18.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F135 = design.feature("F135", () => finish(box(p.f135Length, p.f135Width, p.f135Height), {"placement": {"position": [-7.015000000000001, -32.2, 2.6], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F138 = design.feature("F138", () => finish(box(p.f138Length, p.f138Width, p.f138Height), {"placement": {"position": [0.3, -14.8, -1.639999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F139 = design.feature("F139", () => finish(box(p.f139Length, p.f139Width, p.f139Height), {"placement": {"position": [3.6, -24.45, -3.039999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F141 = design.feature("F141", () => finish(prism(sketch.F141_profiles, [0.0, 0.0, p.f141Length]), {"placement": {"position": [0.0, -18.6, 0.0], "quaternion": [0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F142 = design.feature("F142", () => finish(cylinder(p.f142Radius, p.f142Height), {"placement": {"position": [4.8, -22.6, -1.65], "quaternion": [0.0, 0.7071067811865475, 0.0, 0.7071067811865476]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F144 = design.feature("F144", () => finish(box(p.f144Length, p.f144Width, p.f144Height), {"placement": {"position": [4.8, -24.799999999999997, -3.139999999999999], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const HarnessPCB = design.feature("HarnessPCB", () => external_harness_j533("HarnessPCB"))
  const SocketJig = design.feature("SocketJig", () => finish(compound([F149()]), { color: blackPlastic }))
  const F149 = design.feature("F149", () => finish(cut(F147(), F148()), {"refine": true, "placement": {"position": [45.0, 0.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.14901960784313725, 0.16862745098039217, 0.18823529411764706, 1.0]}))
  const F147 = design.feature("F147", () => finish(box(p.f147Length, p.f147Width, p.f147Height), {"placement": {"position": [0.0, -27.5, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const F148 = design.feature("F148", () => finish(box(p.f148Length, p.f148Width, p.f148Height), {"placement": {"position": [1.2, -26.9, -0.1], "quaternion": [0.0, 0.0, 0.0, 1.0]}, "color": [0.8, 0.8, 0.9019607843137255, 1.0]}))
  const selected: Record<string, () => any> = {TopShell, BottomShell, Latch, HarnessPCB, SocketJig}
  if (selectedPart) {
    if (!selected[selectedPart]) throw Error("Unknown part: " + selectedPart)
    return assembly({ [selectedPart]: selected[selectedPart]!() })
  }
  return assembly({"v0-j533-top": TopShell(), "v0-j533-bottom": BottomShell(), "v0-j533-latch": Latch(), "harness-j533-pcb": HarnessPCB()})
}

export default function build() { return construct(dimensions) }
export function part(name: string) { return construct(dimensions, name) }
