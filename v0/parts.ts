// Editable brepjs construction of the saved native design. Dimensions use millimeters.
import { init, colorShape, type AnyShape } from 'brepjs'
import { box, cylinder, cone, prism, copy, compound, union, cut, common, round, bevel, mirror, matrix, loft, repair, clean, move, placed, profile, wire, edge, revolve } from '../src/geometry.ts'
import { assembly } from '../src/assembly.ts'
import { item, buildStep } from '../src/bom.ts'
import screw from '../screw/model.ts'
import { component as insert, descriptor as insertItem } from '../m2-insert/model.ts'
import { holder, holderItem } from '../lens-mount/model.ts'
import * as sketch from './profiles.ts'
import { component as external_cam_rev_b } from "../cam/rev-b/model.ts"
import { component as external_lens_road } from "../lens-4.6mm-ir/model.ts"
import { component as external_lens_wide } from "../lens-wide-1.7mm-ir/model.ts"
import { component as external_lens_driver } from "../lens-cabin-1.7mm/model.ts"
import { component as cam1Flex } from "../cam1-flex/rev-a/model.ts"
import { component as cam23Flex } from "../cam23-flex/rev-b/model.ts"
import { screwSeat } from "./antenna.ts"
await init()
export const source = {"file": "hardware/freecad/v0/v0.FCStd", "sha256": "e4743526fd3e6e0c22650c9fdee456271cd1b4964f128801ba349957e0f5503e"}
/** Build steps of the cameras. The camera module holds the three cameras. */
export const cameraSteps = {
  module: { id: 'v0-cam-module', name: 'Camera module' },
  road: { id: 'v0-cam-road', name: 'Road camera' },
  wide: { id: 'v0-cam-wide', name: 'Wide camera' },
  driver: { id: 'v0-cam-driver', name: 'Driver camera' },
}
/** M2 x 4 mm countersunk lens-fixing screw in the radial tapped hole of the holder barrel (holder +Y side; the side is not verified).
 * The tip touches the M12 lens thread, so the head stands off the barrel. */
const lensScrew = { length: 4, head: 1, thread: 6, height: 1.6 + holder.bodyHeight + holder.setScrewHeight }
/** `caseScrew` sets the length and head seat of the four case screws. V0 uses M2 x 10 mm screws on seats at `screwSeat` (Z=50.835584721160366).
 * The default build returns the camera module, the heat-set inserts of the case (`Case inserts`, see `fitCase` in v0/case.ts), and the case screws. */
export default function build(selected?: string, caseScrew = { length: 10, seat: screwSeat }) {
  using fastener6 = screw({ diameter: 2, length: 6, head: 'domed', headDiameter: 3.5, headHeight: 1.1 })
  using fastener6Up = placed(fastener6, { position: [0, 0, 0], quaternion: [1, 0, 0, 0] })
  using caseFastener = screw({ diameter: 2, length: caseScrew.length, head: 'domed', headDiameter: 3.5, headHeight: 1.1 })
  using lensFastener = screw({ diameter: 2, length: lensScrew.length, head: 'countersunk', headDiameter: 4, headHeight: lensScrew.head })
  using lensFastenerRadial = placed(lensFastener, { position: [0, lensScrew.thread + lensScrew.length - lensScrew.head, lensScrew.height], quaternion: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] })
  using roadLensScrew = placed(lensFastenerRadial, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using wideLensScrew = placed(lensFastenerRadial, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using driverLensScrew = placed(lensFastenerRadial, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  // The radial tapped M2 hole in the holder barrel, at the simplified M2 screw diameter.
  using setScrewHole = cylinder(1, 10, [0, 0, lensScrew.height], [0, 1, 0])
  using s1267 = external_cam_rev_b()
  using s1268 = placed(s1267, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1269 = external_lens_road("lens_road")
  using s1270 = placed(s1269, {"position": [-25.2, -26.278601535074692, 16.62029023505387], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1271 = box(16, 16, 7, [-8.0, -8.0, 1.6])
  using s1272 = cylinder(2, 7, [-10.0, 0.0, 1.6])
  using s1273 = box(2, 4, 7, [-10.0, -2.0, 1.6])
  using s1274 = union([s1271, s1272, s1273])
  using s1275 = cylinder(2, 7, [10.0, 0.0, 1.6])
  using s1276 = box(2, 4, 7, [8.0, -2.0, 1.6])
  using s1277 = union([s1274, s1275, s1276])
  using s1278 = cylinder(7.75, 3, [0.0, 0.0, 8.6])
  using s1279 = union([s1277, s1278])
  using s1280 = box(14.5, 14.5, 5.5, [-7.25, -7.25, 1.6])
  using s1281 = cut(s1279, s1280)
  using s1282 = cylinder(6, 10, [0.0, 0.0, 1.6])
  using s1283 = cut(s1281, s1282)
  using s1284 = cylinder(1, 7, [-10.0, 0.0, 1.6])
  using s1285 = cut(s1283, s1284)
  using s1286 = cylinder(1, 7, [10.0, 0.0, 1.6])
  using s1287 = cut(s1285, s1286)
  using s1287Hole = cut(s1287, setScrewHole)
  using s1288 = clean(s1287Hole)
  using s1289 = placed(s1288, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1293 = placed(fastener6Up, { position: [-10, 0, 0], quaternion: [0, 0, 0, 1] })
  using s1294 = placed(s1293, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1298 = placed(fastener6Up, { position: [10, 0, 0], quaternion: [0, 0, 0, 1] })
  using s1299 = placed(s1298, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1302 = placed(fastener6, { position: [-10.1, 8.1, 1.6], quaternion: [0, 0, 0, 1] })
  using s1303 = placed(s1302, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1306 = insert([-10.1, 8.1, -3.0])
  using s1307 = placed(s1306, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1310 = placed(fastener6, { position: [10.1, 8.1, 1.6], quaternion: [0, 0, 0, 1] })
  using s1311 = placed(s1310, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1314 = insert([10.1, 8.1, -3.0])
  using s1315 = placed(s1314, {"position": [-25.2, -23.204629026624815, 15.054023010952447], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1316 = placed(s1267, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1317 = external_lens_wide("lens_wide")
  using s1318 = placed(s1317, {"position": [25.2, -29.371106979227875, 18.196000461549957], "quaternion": [3.1993809741923786e-17, -0.5224985647159511, 0.852640164354091, 5.220915240503552e-17]})
  using s1319 = box(16, 16, 7, [-8.0, -8.0, 1.6])
  using s1320 = cylinder(2, 7, [-10.0, 0.0, 1.6])
  using s1321 = box(2, 4, 7, [-10.0, -2.0, 1.6])
  using s1322 = union([s1319, s1320, s1321])
  using s1323 = cylinder(2, 7, [10.0, 0.0, 1.6])
  using s1324 = box(2, 4, 7, [8.0, -2.0, 1.6])
  using s1325 = union([s1322, s1323, s1324])
  using s1326 = cylinder(7.75, 3, [0.0, 0.0, 8.6])
  using s1327 = union([s1325, s1326])
  using s1328 = box(14.5, 14.5, 5.5, [-7.25, -7.25, 1.6])
  using s1329 = cut(s1327, s1328)
  using s1330 = cylinder(6, 10, [0.0, 0.0, 1.6])
  using s1331 = cut(s1329, s1330)
  using s1332 = cylinder(1, 7, [-10.0, 0.0, 1.6])
  using s1333 = cut(s1331, s1332)
  using s1334 = cylinder(1, 7, [10.0, 0.0, 1.6])
  using s1335 = cut(s1333, s1334)
  using s1335Hole = cut(s1335, setScrewHole)
  using s1336 = clean(s1335Hole)
  using s1337 = placed(s1336, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1341 = placed(fastener6Up, { position: [-10, 0, 0], quaternion: [0, 0, 0, 1] })
  using s1342 = placed(s1341, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1346 = placed(fastener6Up, { position: [10, 0, 0], quaternion: [0, 0, 0, 1] })
  using s1347 = placed(s1346, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1350 = placed(fastener6, { position: [-10.1, 8.1, 1.6], quaternion: [0, 0, 0, 1] })
  using s1351 = placed(s1350, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1354 = insert([-10.1, 8.1, -3.0])
  using s1355 = placed(s1354, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1358 = placed(fastener6, { position: [10.1, 8.1, 1.6], quaternion: [0, 0, 0, 1] })
  using s1359 = placed(s1358, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1362 = insert([10.1, 8.1, -3.0])
  using s1363 = placed(s1362, {"position": [25.2, -23.204629026625003, 15.054023010952536], "quaternion": [0.5224985647159511, 0.0, 0.0, 0.8526401643540907]})
  using s1364 = placed(s1267, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1365 = external_lens_driver("lens_driver")
  using s1366 = placed(s1365, {"position": [0.0, -31.448631286517305, 20.608437591575814], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, 0.0]})
  using s1367 = box(16, 16, 7, [-8.0, -8.0, 1.6])
  using s1368 = cylinder(2, 7, [-10.0, 0.0, 1.6])
  using s1369 = box(2, 4, 7, [-10.0, -2.0, 1.6])
  using s1370 = union([s1367, s1368, s1369])
  using s1371 = cylinder(2, 7, [10.0, 0.0, 1.6])
  using s1372 = box(2, 4, 7, [8.0, -2.0, 1.6])
  using s1373 = union([s1370, s1371, s1372])
  using s1374 = cylinder(7.75, 3, [0.0, 0.0, 8.6])
  using s1375 = union([s1373, s1374])
  using s1376 = box(14.5, 14.5, 5.5, [-7.25, -7.25, 1.6])
  using s1377 = cut(s1375, s1376)
  using s1378 = cylinder(6, 10, [0.0, 0.0, 1.6])
  using s1379 = cut(s1377, s1378)
  using s1380 = cylinder(1, 7, [-10.0, 0.0, 1.6])
  using s1381 = cut(s1379, s1380)
  using s1382 = cylinder(1, 7, [10.0, 0.0, 1.6])
  using s1383 = cut(s1381, s1382)
  using s1383Hole = cut(s1383, setScrewHole)
  using s1384 = clean(s1383Hole)
  using s1385 = placed(s1384, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1388 = placed(fastener6Up, { position: [-10, 0, 0], quaternion: [0, 0, 0, 1] })
  using s1389 = placed(s1388, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1392 = placed(fastener6Up, { position: [10, 0, 0], quaternion: [0, 0, 0, 1] })
  using s1393 = placed(s1392, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1396 = placed(fastener6Up, { position: [-10.1, -8.1, 0], quaternion: [0, 0, 0, 1] })
  using s1397 = placed(s1396, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1400 = insert([-10.1, -8.1, 1.60596])
  using s1401 = placed(s1400, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1404 = placed(fastener6Up, { position: [10.1, -8.1, 0], quaternion: [0, 0, 0, 1] })
  using s1405 = placed(s1404, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1408 = insert([10.1, -8.1, 1.60596])
  using s1409 = placed(s1408, {"position": [0.0, -36.97582792445263, 24.77347900380648], "quaternion": [0.0, 0.8949343616020239, 0.4461978131098113, -0.0]})
  using s1412 = insert([19.010834, 24.47789897590065, 40.612361])
  using s1415 = placed(caseFastener, { position: [19.010834, 24.47789897590065, caseScrew.seat], quaternion: [0, 0, 0, 1] })
  using s1418 = insert([34.9722870501, -23.5940693025, 40.612361])
  using s1421 = placed(caseFastener, { position: [34.9722870501, -23.5940693025, caseScrew.seat], quaternion: [0, 0, 0, 1] })
  using s1424 = insert([-38.989177, -24.5220030241, 40.612361])
  using s1427 = placed(caseFastener, { position: [-38.989177, -24.5220030241, caseScrew.seat], quaternion: [0, 0, 0, 1] })
  using s1430 = insert([-38.989177, 24.47789897590065, 40.612361])
  using s1433 = placed(caseFastener, { position: [-38.989177, 24.47789897590065, caseScrew.seat], quaternion: [0, 0, 0, 1] })
  using s1434 = cam1Flex("Cam1Flex")
  using s1435 = cam23Flex("Cam2Flex")
  using s1436 = cam23Flex("Cam3Flex")
  const parts = {
    "CameraRoadPCB": colorShape(s1268, [0.4000000000000001, 0.9999999999999999, 0.9999999999999999, 1.0]),
    "CameraRoadLens": colorShape(s1270, [0.4000000000000001, 0.9999999999999999, 0.9999999999999999, 1.0]),
    "CameraRoadHolder": colorShape(s1289, [0.06274509803921569, 0.06666666666666668, 0.07450980392156864, 1]),
    "CameraRoadHolderScrew1": colorShape(s1294, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraRoadHolderScrew2": colorShape(s1299, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraRoadCaseScrew1": colorShape(s1303, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraRoadInsert1": colorShape(s1307, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "CameraRoadCaseScrew2": colorShape(s1311, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraRoadInsert2": colorShape(s1315, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "CameraRoadLensScrew": colorShape(roadLensScrew, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraWidePCB": colorShape(s1316, [0.4000000000000001, 0.9999999999999999, 0.9999999999999999, 1.0]),
    "CameraWideLens": colorShape(s1318, [0.4000000000000001, 0.9999999999999999, 0.9999999999999999, 1.0]),
    "CameraWideHolder": colorShape(s1337, [0.06274509803921569, 0.06666666666666668, 0.07450980392156864, 1]),
    "CameraWideHolderScrew1": colorShape(s1342, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraWideHolderScrew2": colorShape(s1347, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraWideCaseScrew1": colorShape(s1351, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraWideInsert1": colorShape(s1355, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "CameraWideCaseScrew2": colorShape(s1359, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraWideInsert2": colorShape(s1363, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "CameraWideLensScrew": colorShape(wideLensScrew, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraDriverPCB": colorShape(s1364, [0.4000000000000001, 0.9999999999999999, 0.9999999999999999, 1.0]),
    "CameraDriverLens": colorShape(s1366, [0.4000000000000001, 0.9999999999999999, 0.9999999999999999, 1.0]),
    "CameraDriverHolder": colorShape(s1385, [0.06274509803921569, 0.06666666666666668, 0.07450980392156864, 1]),
    "CameraDriverHolderScrew1": colorShape(s1389, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraDriverHolderScrew2": colorShape(s1393, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraDriverCaseScrew1": colorShape(s1397, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraDriverInsert1": colorShape(s1401, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "CameraDriverCaseScrew2": colorShape(s1405, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "CameraDriverInsert2": colorShape(s1409, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "CameraDriverLensScrew": colorShape(driverLensScrew, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "ComputeInsert0": colorShape(s1412, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "ComputeScrew0": colorShape(s1415, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "ComputeInsert1": colorShape(s1418, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "ComputeScrew1": colorShape(s1421, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "ComputeInsert2": colorShape(s1424, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "ComputeScrew2": colorShape(s1427, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "ComputeInsert3": colorShape(s1430, [0.7215686274509804, 0.5490196078431373, 0.25098039215686274, 1]),
    "ComputeScrew3": colorShape(s1433, [0.09019607843137256, 0.09803921568627452, 0.10588235294117648, 1]),
    "Cam1Flex": colorShape(s1434, [0.7176470588235294, 0.47843137254901963, 0.1411764705882353, 1]),
    "Cam2Flex": colorShape(s1435, [0.7176470588235294, 0.47843137254901963, 0.1411764705882353, 1]),
    "Cam3Flex": colorShape(s1436, [0.7176470588235294, 0.47843137254901963, 0.1411764705882353, 1]),
  }
  if (selected) {
    if (!(selected in parts)) throw Error("Unknown V0 part: " + selected)
    return assembly({ [selected]: parts[selected as keyof typeof parts] })
  }
  for (const [name, shape] of Object.entries(parts)) {
    if (name.endsWith('Holder')) item(shape, holderItem)
    if (name.includes('Insert')) item(shape, insertItem)
  }
  const pick = (pattern: RegExp, rename: (name: string) => string) => Object.fromEntries(Object.entries(parts).filter(([name]) => pattern.test(name)).map(([name, shape]) => [rename(name), shape]))
  // A camera build step: PCB, flex, holder with its two screws, lens, lens-fixing screw, and the two screws into the case. The inserts are in the case.
  const camera = (prefix: 'CameraRoad' | 'CameraWide' | 'CameraDriver', flex: 'Cam1Flex' | 'Cam2Flex' | 'Cam3Flex', step: { id: string; name: string }) =>
    buildStep(assembly({ ...pick(new RegExp(`^${prefix}(?!Insert)`), (name) => name.slice(prefix.length)), Flex: parts[flex] }), step)
  const steps: AnyShape[] = []
  try {
    const Road = camera('CameraRoad', 'Cam2Flex', cameraSteps.road); steps.push(Road)
    const Wide = camera('CameraWide', 'Cam3Flex', cameraSteps.wide); steps.push(Wide)
    const Cabin = camera('CameraDriver', 'Cam1Flex', cameraSteps.driver); steps.push(Cabin)
    const cameras = buildStep(assembly({ Road, Wide, Cabin }), cameraSteps.module); steps.push(cameras)
    return assembly({
      Cameras: cameras,
      'Case inserts': pick(/Insert/, (name) => name.replace(/^CameraDriver/, 'Cabin').replace(/^Camera/, '').replace(/^Compute/, 'Case')),
      'Case fasteners': pick(/^ComputeScrew/, (name) => name.replace(/^Compute/, '')),
    })
  } finally { steps.forEach(shape => shape[Symbol.dispose]()) }
}
