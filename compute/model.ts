export const kind = 'assembly'
// The complete compute assembly. V0 rotates this module back into its enclosure frame.
import { init, colorShape, type AnyShape } from 'brepjs'
import { box, cylinder, cone, prism, union, cut, round, clean, placed } from '../src/geometry.ts'
import { assembly } from '../src/assembly.ts'
import { blackPlastic, blueThermalPad } from '../src/materials.ts'
import { item, buildStep } from '../src/bom.ts'
import screw from '../screw/model.ts'
import fanConnector from '../molex-51021-0400/model.ts'
import { mountingScrews, fanItems } from '../fan-mount/model.ts'
import { heatsinkItems } from '../heatsink/model.ts'
import { spacerItem as usbCSpacerItem } from '../usb-c/spacer/model.ts'
import * as sketch from './profiles.ts'
import { component as external_dragon, withFactoryPorts } from "../dragon-q6a/model.ts"
import { component as external_panda_rev_a } from "../hat/rev-a/model.ts"
import { component as external_panda_rev_b } from "../hat/rev-b/model.ts"
import { component as external_usb_c_rev_b } from "../usb-c/pcb/rev-b/model.ts"
import { component as external_ufs } from "../ufs/model.ts"
import { component as external_fan } from "../noctua-nf-a4x10-5v-pwm/model.ts"
await init()
export const source = {"file": "hardware/freecad/v0/v0.FCStd", "sha256": "e4743526fd3e6e0c22650c9fdee456271cd1b4964f128801ba349957e0f5503e"}
export const nativeParts = ["G00015", "G01477", "G01402", "G01361", "G00002", "G01476", "USBCSpacer", "HeatsinkPandaScrew0", "HeatsinkPandaScrew1", "HeatsinkDragonScrew0", "HeatsinkDragonScrew1", "HeatsinkSpacer1", "HeatsinkSpacer2", "DragonThermalPad"] as const

/** Build step of the v0 compute module (Panda rev B, USB-C rev B). */
export const computeStep = { id: 'v0-compute', name: 'Compute module' }

/** Panda rev B in the v0 frame: its bottom side faces the heatsink at Z=31.215584821160366.
 * KiCad X 59.955 and Y 47.52177 (rev B H1 and H2 on the heatsink screws) map to the v0 origin. */
const pandaRevBPose = { position: [59.955, 47.52177, 31.215584821160366] as [number, number, number], quaternion: [0, 1, 0, 0] as [number, number, number, number] }
function pandaRevB() {
  using board = external_panda_rev_b("board")
  return placed(board, pandaRevBPose)
}
function pandaRevA() {
  using board = external_panda_rev_a("board")
  return placed(board, {"position": [-2.000000000000001, 0.24176897590069088, 31.215584821160366], "quaternion": [-6.123233995736766e-17, 1.0, 0.0, 0.0]})
}

/** `panda` returns the HAT board in the installed v0 frame (default: rev B).
 * `usbC` returns the USB-C board with its posts in the saved USB-C datum (default: rev B).
 * `step` names the build step of the module; the robotics module has none.
 * `dragonScrew` sets the length and head seat of the two Dragon-side heatsink screws (v0 runs M2 x 10 mm through the antenna board). */
function construct(
  selected?: string,
  stockPorts = false,
  panda: () => AnyShape = pandaRevB,
  usbC: () => AnyShape = () => external_usb_c_rev_b("board"),
  step: { id: string; name: string } | null = computeStep,
  dragonScrew = { length: 6, seat: 44.815584821160364 },
) {
  using fastener6 = screw({ diameter: 2, length: 6, head: 'domed', headDiameter: 3.5, headHeight: 1.1 })
  using fastener6Up = placed(fastener6, { position: [0, 0, 0], quaternion: [1, 0, 0, 0] })
  using dragonFastener = screw({ diameter: 2, length: dragonScrew.length, head: 'domed', headDiameter: 3.5, headHeight: 1.1 })
  using s1074 = stockPorts ? withFactoryPorts() : external_dragon("G00015")
  using s1075 = placed(s1074, {"position": [3.8, 0.4417689759006907, 44.815584821160364], "quaternion": [1.0, 0.0, 0.0, 0.0]})
  using s1077 = panda()
  using cablePlug = fanConnector()
  // CN1 in the saved Panda rev-A datum. The 53398/51021 pair has a 5.7 mm mated height.
  using plugAtHeader = placed(cablePlug, { position: [-2, 23.25, -3.81], quaternion: [0, Math.SQRT1_2, -Math.SQRT1_2, 0] })
  using fittedPlug = placed(plugAtHeader, { position: [-2.000000000000001, 0.24176897590069088, 31.215584821160366], quaternion: [-6.123233995736766e-17, 1.0, 0.0, 0.0] })
  using s1078 = usbC()
  using s1079 = placed(s1078, {"position": [35.10000000000001, 4.4417689759008345, 43.21558482116036], "quaternion": [0.7071067811865476, -0.7071067811865475, 0.0, 0.0]})
  using s1080 = external_ufs("ufs")
  using s1081 = placed(s1080, {"position": [3.8, 0.4417689759006907, 44.815584821160364], "quaternion": [1.0, 0.0, 0.0, 0.0]})
  using s1082 = external_fan("fan")
  using s1083 = placed(s1082, {"position": [0.0, 0.0, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]})
  using s1084 = prism(sketch.profile184, [0.0, 2.5, 5e-16])
  using s1085 = union([s1084])
  using s1086 = clean(s1085)
  using s1087 = round(s1086, 1.0, sketch.profile185, sketch.profile186)
  using s1088 = clean(s1087)
  using s1089 = prism(sketch.profile187, [0.0, 1.9, 3.7999999999999996e-16])
  using s1090 = union([s1089])
  using s1091 = clean(s1090)
  using s1092 = cut(s1088, s1091)
  using s1093 = clean(s1092)
  using s1094 = prism(sketch.profile188, [0.0, 1.9, 3.7999999999999996e-16])
  using s1095 = union([s1094])
  using s1096 = clean(s1095)
  using s1097 = cut(s1093, s1096)
  using s1098 = clean(s1097)
  using s1099 = prism(sketch.profile189, [0.0, 2.5, 5e-16])
  using s1100 = prism(sketch.profile190, [0.0, 2.5, 5e-16])
  using s1101 = prism(sketch.profile191, [0.0, 2.5, 5e-16])
  using s1102 = union([s1099, s1100, s1101])
  using s1103 = clean(s1102)
  using s1104 = cut(s1098, s1103)
  using s1105 = clean(s1104)
  using s1106 = cone(1.5, 2.5, 1.0)
  using s1107 = placed(s1106, {"position": [5.5853840564781745, 1.5, 13.921332010323246], "quaternion": [-0.7071067811865476, 0.0, 0.0, 0.7071067811865475]})
  using s1108 = clean(s1107)
  using s1109 = cut(s1105, s1108)
  using s1110 = clean(s1109)
  using s1111 = cone(1.5, 2.5, 1.0)
  using s1112 = placed(s1111, {"position": [9.263535147216619, 1.5, -11.797750487963892], "quaternion": [-0.7071067811865476, 0.0, 0.0, 0.7071067811865475]})
  using s1113 = clean(s1112)
  using s1114 = cut(s1110, s1113)
  using s1115 = clean(s1114)
  using s1116 = cone(1.5, 2.5, 1.0)
  using s1117 = placed(s1116, {"position": [-14.848919203696969, 1.5, -2.1235815223573202], "quaternion": [-0.7071067811865476, 0.0, 0.0, 0.7071067811865475]})
  using s1118 = clean(s1117)
  using s1119 = cut(s1115, s1118)
  using s1120 = clean(s1119)
  using s1121 = prism(sketch.profile192, [0.0, 2.5, 5e-16])
  using s1122 = union([s1121])
  using s1123 = clean(s1122)
  using s1124 = cut(s1120, s1123)
  using s1125 = clean(s1124)
  using s1126 = prism(sketch.profile193, [0.0, 1.9, 3.7999999999999996e-16])
  using s1127 = union([s1126])
  using s1128 = clean(s1127)
  using s1129 = cut(s1125, s1128)
  using fanScrews = mountingScrews()
  using s1130 = assembly({ Fan: s1083, Clip: item(colorShape(s1129, blackPlastic), fanItems.clip), Screws: fanScrews })
  using s1131 = placed(s1130, {"position": [-0.020116, -0.02395702409930941, 40.11558482116036], "quaternion": [0.08315149122450696, 0.7022007045760784, -0.7022007045760782, -0.08315149122450702]})
  using s1132 = prism(sketch.profile194, [0.0, 0.0, 2.0])
  using s1133 = union([s1132])
  using s1134 = clean(s1133)
  using s1135 = prism(sketch.profile195, [-0.0, -0.0, -100.0])
  using s1136 = prism(sketch.profile196, [-0.0, -0.0, -100.0])
  using s1137 = union([s1135, s1136])
  using s1138 = cut(s1134, s1137)
  using s1139 = clean(s1138)
  using s1140 = prism(sketch.profile197, [0.0, 0.0, 6.899999999999999])
  using s1141 = prism(sketch.profile198, [0.0, 0.0, 6.899999999999999])
  using s1142 = prism(sketch.profile199, [0.0, 0.0, 6.899999999999999])
  using s1143 = prism(sketch.profile200, [0.0, 0.0, 6.899999999999999])
  using s1144 = prism(sketch.profile201, [0.0, 0.0, 6.899999999999999])
  using s1145 = prism(sketch.profile202, [0.0, 0.0, 6.899999999999999])
  using s1146 = prism(sketch.profile203, [0.0, 0.0, 6.899999999999999])
  using s1147 = prism(sketch.profile204, [0.0, 0.0, 6.899999999999999])
  using s1148 = prism(sketch.profile205, [0.0, 0.0, 6.899999999999999])
  using s1149 = prism(sketch.profile206, [0.0, 0.0, 6.899999999999999])
  using s1150 = prism(sketch.profile207, [0.0, 0.0, 6.899999999999999])
  using s1151 = prism(sketch.profile208, [0.0, 0.0, 6.899999999999999])
  using s1152 = union([s1140, s1141, s1142, s1143, s1144, s1145, s1146, s1147, s1148, s1149, s1150, s1151])
  using s1153 = union([s1139, s1152])
  using s1154 = clean(s1153)
  using s1155 = prism(sketch.profile209, [-0.0, -0.0, -2.0])
  using s1156 = prism(sketch.profile210, [-0.0, -0.0, -2.0])
  using s1157 = union([s1155, s1156])
  using s1158 = cut(s1154, s1157)
  using s1159 = clean(s1158)
  using s1160 = prism(sketch.profile211, [0.0, 0.0, 8.899999999999999])
  using s1161 = union([s1160])
  using s1162 = union([s1159, s1161])
  using s1163 = clean(s1162)
  using s1164 = prism(sketch.profile212, [-0.0, -0.0, -6.899999999999999])
  using s1165 = union([s1164])
  using s1166 = cut(s1163, s1165)
  using s1167 = clean(s1166)
  using s1168 = prism(sketch.profile213, [-0.0, -0.0, -2.0])
  using s1169 = prism(sketch.profile214, [-0.0, -0.0, -2.0])
  using s1170 = prism(sketch.profile215, [-0.0, -0.0, -2.0])
  using s1171 = union([s1168, s1169, s1170])
  using s1172 = cut(s1167, s1171)
  using s1173 = clean(s1172)
  using s1174 = prism(sketch.profile216, [-0.0, -0.0, -6.899999999999999])
  using s1175 = union([s1174])
  using s1176 = cut(s1173, s1175)
  using s1177 = clean(s1176)
  using s1178 = prism(sketch.profile217, [0.0, 0.0, 8.899999999999999])
  using s1179 = union([s1178])
  using s1180 = union([s1177, s1179])
  using s1181 = clean(s1180)
  using s1182 = prism(sketch.profile218, [-0.0, -0.0, -100.0])
  using s1183 = prism(sketch.profile219, [-0.0, -0.0, -100.0])
  using s1184 = union([s1182, s1183])
  using s1185 = cut(s1181, s1184)
  using s1186 = clean(s1185)
  using s1187 = clean(s1186)
  using s1188 = prism(sketch.profile220, [-0.0, -0.0, -6.899999999999999])
  using s1189 = union([s1188])
  using s1190 = cut(s1187, s1189)
  using s1191 = clean(s1190)
  using s1192 = round(s1191, 2.0, sketch.profile221, sketch.profile222)
  using s1193 = clean(s1192)
  using s1194 = clean(s1193)
  using s1195 = clean(s1194)
  using s1196 = prism(sketch.profile223, [-0.0, -0.0, -2.0])
  using s1197 = union([s1196])
  using s1198 = cut(s1195, s1197)
  using s1199 = clean(s1198)
  using s1200 = prism(sketch.profile224, [0.0, 0.0, 1.0])
  using s1201 = union([s1200])
  using s1202 = cut(s1199, s1201)
  using s1203 = clean(s1202)
  using s1204 = round(s1203, 1.0, sketch.profile225, sketch.profile226)
  using s1205 = clean(s1204)
  using s1206 = round(s1205, 0.5, sketch.profile227, sketch.profile228)
  using s1207 = clean(s1206)
  using s1208 = round(s1207, 1.0, sketch.profile229, sketch.profile230)
  using s1209 = clean(s1208)
  using s1210 = round(s1209, 0.4, sketch.profile231, sketch.profile232)
  using s1211 = clean(s1210)
  using s1212 = round(s1211, 0.5, sketch.profile233, sketch.profile234)
  using s1213 = clean(s1212)
  using s1214 = prism(sketch.profile235, [-0.0, -0.0, -10.899999999999999])
  using s1215 = union([s1214])
  using s1216 = cut(s1213, s1215)
  using s1217 = clean(s1216)
  using s1218 = prism(sketch.profile236, [-0.0, -0.0, -10.899999999999999])
  using s1219 = union([s1218])
  using s1220 = cut(s1217, s1219)
  using s1221 = clean(s1220)
  using s1222 = prism(sketch.profile237, [-0.0, -0.0, -2.0])
  using s1223 = union([s1222])
  using s1224 = cut(s1221, s1223)
  using s1225 = placed(s1224, {"position": [0.0, 0.0417689759006906, 44.815584821160364], "quaternion": [1.0, 0.0, 0.0, 0.0]})
  using s1226 = prism(sketch.profile238, [-0.0, -0.0, -0.4])
  using s1227 = union([s1226])
  using s1228 = placed(s1227, {"position": [35.10000000000001, 4.4417689759008345, 43.21558482116036], "quaternion": [0.7071067811865476, -0.7071067811865475, 0.0, 0.0]})
  using s1235 = placed(fastener6Up, {"position": [19.0112, -24.52203102409931, 29.579384821160364], "quaternion": [6.123233995736766e-17, 0.0, 1.0, -0.0]})
  using s1242 = placed(fastener6Up, {"position": [-30.1812, 15.899068975900692, 29.579384821160364], "quaternion": [6.123233995736766e-17, 0.0, 1.0, -0.0]})
  using s1249 = placed(dragonFastener, {"position": [19.0112, -24.52203102409931, dragonScrew.seat], "quaternion": [0.0, 0.0, 0.0, 1.0]})
  using s1256 = placed(dragonFastener, {"position": [-30.1812, 15.899068975900692, dragonScrew.seat], "quaternion": [0.0, 0.0, 0.0, 1.0]})
  using s1257 = cylinder(2.5, 1.5, [19.0112, 24.5638, 1.2])
  using s1258 = cylinder(1.3, 1.5, [19.0112, 24.5638, 1.2])
  using s1259 = cut(s1257, s1258)
  using s1260 = placed(s1259, {"position": [0.0, 0.0417689759006906, 44.815584821160364], "quaternion": [1.0, 0.0, 0.0, 0.0]})
  using s1261 = cylinder(2.5, 1.5, [-30.1812, -15.8573, 1.2])
  using s1262 = cylinder(1.3, 1.5, [-30.1812, -15.8573, 1.2])
  using s1263 = cut(s1261, s1262)
  using s1264 = placed(s1263, {"position": [0.0, 0.0417689759006906, 44.815584821160364], "quaternion": [1.0, 0.0, 0.0, 0.0]})
  using s1265 = box(30, 30, 0.5, [-20.5, -14.6, 2.2])
  using s1266 = placed(s1265, {"position": [0.0, 0.0417689759006906, 44.815584821160364], "quaternion": [1.0, 0.0, 0.0, 0.0]})
  const parts = {
    "G00015": s1075,
    "G01477": s1077,
    "G01402": s1079,
    "G01361": s1081,
    "G00002": s1131,
    "G01476": colorShape(s1225, [0.1411764705882353, 0.14901960784313725, 0.1607843137254902, 1]),
    "USBCSpacer": colorShape(s1228, blackPlastic),
    "HeatsinkPandaScrew0": colorShape(s1235, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "HeatsinkPandaScrew1": colorShape(s1242, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "HeatsinkDragonScrew0": colorShape(s1249, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "HeatsinkDragonScrew1": colorShape(s1256, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "HeatsinkSpacer1": colorShape(s1260, [0.5215686274509804, 0.5333333333333333, 0.5490196078431373, 1]),
    "HeatsinkSpacer2": colorShape(s1264, [0.5215686274509804, 0.5333333333333333, 0.5490196078431373, 1]),
    "DragonThermalPad": colorShape(s1266, blueThermalPad),
  }
  item(parts.G01476, heatsinkItems.heatsink)
  item(parts.HeatsinkSpacer1, heatsinkItems.spacer)
  item(parts.HeatsinkSpacer2, heatsinkItems.spacer)
  item(parts.DragonThermalPad, heatsinkItems.thermalPad)
  if (selected) {
    if (!(selected in parts)) throw Error('Unknown compute part: ' + selected)
    return assembly({ [selected]: parts[selected as keyof typeof parts] })
  }
  // The fan build step: fan, clip, three screws, and the cable plug.
  using fan = buildStep(assembly({ ...parts.G00002.cadParts, Connector: fittedPlug }), fanItems.step)
  const module = assembly({
      Dragon: parts.G00015, Panda: parts.G01477, UFS: parts.G01361,
      'Fan mount': fan,
      Heatsink: { Heatsink: parts.G01476, Spacer1: parts.HeatsinkSpacer1, Spacer2: parts.HeatsinkSpacer2,
        PandaScrew1: parts.HeatsinkPandaScrew0, PandaScrew2: parts.HeatsinkPandaScrew1,
        DragonScrew1: parts.HeatsinkDragonScrew0, DragonScrew2: parts.HeatsinkDragonScrew1, 'Thermal pad': parts.DragonThermalPad },
      ...(stockPorts ? {} : { 'USB-C': parts.G01402, 'USB-C spacer': item(parts.USBCSpacer, usbCSpacerItem) }),
  })
  return step ? buildStep(module, step) : module
}

function oriented(selected?: string) {
  using module = construct(selected)
  return placed(module, { position: [0, 0, 0], quaternion: [1, 0, 0, 0] })
}
export default function build() { return oriented() }
export function part(name: string) { return oriented(name) }

// The robotics enclosure uses the unrotated v0 mounting datum with Panda rev A and factory Dragon ports.
export function roboticsCompute() { return construct(undefined, true, pandaRevA, undefined, null) }

/** Compute module in the unrotated v0 mounting datum. */
export function installedCompute(selected?: string, dragonScrew = { length: 6, seat: 44.815584821160364 }) {
  return construct(selected, false, pandaRevB, () => external_usb_c_rev_b("board"), computeStep, dragonScrew)
}
