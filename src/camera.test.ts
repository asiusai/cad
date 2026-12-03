import { expect, test } from 'bun:test'
import { cameraClipping } from './camera.ts'

test('camera depth distinguishes PCB layers while orbiting, zooming, and panning', () => {
  // Cam rev B: 24 × 20 × 4 mm, including a 0.01 mm pad-to-mask gap.
  const radius = Math.hypot(24, 20, 4) / 2
  for (const distance of [56, 160, 560]) {
    const { near, far } = cameraClipping(distance, radius)
    expect(near).toBeLessThan(distance - radius)
    expect(far).toBeGreaterThan(distance + radius)
    const depth = (z: number) => far / (far - near) - far * near / ((far - near) * z)
    // At least eight depth-buffer steps, even at the far side of the board.
    expect((depth(distance + radius + .01) - depth(distance + radius)) * (2 ** 24 - 1)).toBeGreaterThan(8)
  }
  for (const distance of [0, 5, -20]) {
    const { near, far } = cameraClipping(distance, radius)
    expect(near).toBeGreaterThan(0)
    expect(near).toBeLessThan(.02)
    expect(far).toBeGreaterThan(near)
    expect(far).toBeGreaterThan(distance + radius)
  }
})
