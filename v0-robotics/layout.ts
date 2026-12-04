import type { Pose } from '../src/geometry.ts'

// Millimeters in the installed v0 compute frame. Keep the port and acoustic datums.
export const floor = 25.714384820081523
export const roof = floor + 30
export const front = -53
export const rear = 31.58775539121
export const cameraY = -39.5
// Shared sensor-board plane balances the two different stock lens lengths.
const forwardCameraZ = 34.9
export const cameras = {
  Road: { x: -25.2, z: forwardCameraZ },
  Wide: { x: 25.2, z: forwardCameraZ },
  Cabin: { x: 0, z: 50.5 },
}
export const computeSeats = [
  [19.010834, 24.4778989759], [39.5, -31.5],
  [-38.989177, -24.5220030241], [-38.989177, 24.4778989759],
] as const

// Upright dock coordinates. The Panda mouth is recessed 1.99 mm above Z0.
const mid = (floor + roof) / 2
export const upright: Pose = { position: [0, -mid, rear], quaternion: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] }
export const caseFrame: Pose = { position: [0, rear, mid], quaternion: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] }
export const panda = { x: -13.385, y: 32.98057592135214 - mid }
// The rev A socket model has its first rigid internal stop at Z5.801.
// Keep 0.10 mm travel in reserve. Set the sliding jaw with the fitted harness.
const plugNose = 6.65
export const plug = { width: 12, depth: 6.5, length: 14, shoulder: 5.70 - plugNose, nose: plugNose }
export const guide = { keyX: -40, keyWidth: 3.4, keyTop: 25, latchX: 32, latchWidth: 8, latchSeat: 21 }
