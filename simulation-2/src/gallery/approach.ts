// Vendored from KilledByAPixel/fxhashArchive (github.com/KilledByAPixel/fxhashArchive),
// MIT licensed — see simulation-2/THIRD_PARTY_LICENSES/fxhashArchive-LICENSE.
// Deviates from the source in one way: projectedRect used EYE_Y for every
// painting's vertical centre when computing its on-screen rectangle. It now
// reads (p.y ?? EYE_Y), matching the same optional per-painting height added to
// types.ts/geometry.ts — otherwise the zoom-to-view rectangle would land at the
// wrong height for any painting hung off the default row. applyPose takes an
// optional eye height, so the camera can rise or bend to stand square in front
// of a print hung above or below the row; without it the print was cut off.
// A painting may lean back (`tilt`, for the laptop's screen); viewingEye goes with it.

// Standing in front of a painting, and where it lands on the screen.
//
// When the camera is on a painting's normal, level, looking straight at it, the
// painting is a rectangle parallel to the image plane — so its projection is an
// axis-aligned rectangle in CSS pixels, and a plain DOM element can be laid over
// it exactly. That is what lets the sandboxed piece run "on the wall" with no
// CSS3D compositing: the camera is steered to the one pose where a 2-D overlay is
// correct, and the overlay is PieceFrame, unchanged.

import { PerspectiveCamera, Vector3 } from 'three'
import type { Painting, Pose } from './types'
import { PAINTING, EYE_Y, FILL } from './constants'

export interface ScreenRect { left: number; top: number; width: number; height: number }

/**
 * How far back to stand so the painting fills `fill` of the viewport on
 * whichever side it hits first. The fov is vertical; the horizontal half-angle's
 * tangent is the vertical one times the screen aspect, so a painting of width w
 * and height h needs the greater of the two distances.
 */
export function viewingDistance(fovDeg: number, aspect: number, w = PAINTING, h = PAINTING, fill = FILL): number {
  const halfTan = Math.tan((fovDeg * Math.PI) / 360)
  return Math.max(h / (2 * fill * halfTan), w / (2 * fill * halfTan * aspect))
}

/** The same for a particular painting, which may ask to be seen from no nearer or no farther. */
function distanceTo(p: Painting, fovDeg: number, aspect: number): number {
  const d = viewingDistance(fovDeg, aspect, p.w, p.h)
  return p.reach ? Math.min(p.reach[1], Math.max(p.reach[0], d)) : d
}

/** On the painting's normal at the viewing distance, facing it. */
export function viewingPose(p: Painting, fovDeg: number, aspect: number): Pose {
  const d = distanceTo(p, fovDeg, aspect) * Math.cos(p.tilt ?? 0)
  return { x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d, yaw: p.yaw + Math.PI }
}

/** Eye height there: level with the middle, or above it for a screen that leans back. */
export function viewingEye(p: Painting, fovDeg: number, aspect: number): number {
  return (p.y ?? EYE_Y) + distanceTo(p, fovDeg, aspect) * Math.sin(p.tilt ?? 0)
}

/** A comfortable distance back — where a `?project=` link puts you. */
export function standingPose(p: Painting, distance = 3): Pose {
  return { x: p.x + Math.sin(p.yaw) * distance, z: p.z + Math.cos(p.yaw) * distance, yaw: p.yaw + Math.PI }
}

/**
 * Put the camera at a pose. The convention for the whole gallery: a pose faces
 * (sin yaw, 0, cos yaw); a three.js camera faces (-sin r, 0, -cos r) for
 * rotation.y = r; so r = yaw + π. Yaw then pitch, so looking up never rolls.
 */
export function applyPose(camera: PerspectiveCamera, pose: Pose, pitch = 0, eye = EYE_Y): void {
  camera.position.set(pose.x, eye, pose.z)
  camera.rotation.set(pitch, pose.yaw + Math.PI, 0, 'YXZ')
  camera.updateMatrixWorld()
}

/** The painting's right-hand direction as a visitor facing it sees it. */
export const paintingRight = (p: Painting) => new Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw))

/**
 * The bounding box of the painting's four corners on screen, in CSS pixels.
 * Exact at the viewing pose; merely a bounding box anywhere else.
 */
export function projectedRect(camera: PerspectiveCamera, p: Painting, width: number, height: number): ScreenRect {
  const right = paintingRight(p)
  const xs: number[] = []
  const ys: number[] = []
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const v = new Vector3(p.x, (p.y ?? EYE_Y) + (sy * p.h) / 2, p.z).addScaledVector(right, (sx * p.w) / 2).project(camera)
    xs.push(((v.x + 1) / 2) * width)
    ys.push(((1 - v.y) / 2) * height)
  }
  const left = Math.min(...xs)
  const top = Math.min(...ys)
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top }
}

/**
 * The whole-pixel rect that certainly covers a projected one.
 *
 * projectedRect is exact, and exact is the trouble: its edges land on fractions
 * of a pixel, the browser lays an element out on whole ones, and whatever it
 * drops leaves the painting quad showing through — a thin bright line along an
 * edge of the running piece. So the overlay is grown outward to whole pixels
 * and then a pixel further, because a whole CSS pixel is still a fraction of a
 * device pixel at 1.5x. The overhang lands on the black mat the frame draws
 * around every painting, which is 30-odd pixels wide at any size worth looking
 * at, so nothing of the picture is covered.
 */
export function coverRect(r: ScreenRect): ScreenRect {
  const left = Math.floor(r.left) - 1
  const top = Math.floor(r.top) - 1
  return {
    left,
    top,
    width: Math.ceil(r.left + r.width) + 1 - left,
    height: Math.ceil(r.top + r.height) + 1 - top,
  }
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/** From a to b the short way round. */
export function lerpAngle(a: number, b: number, t: number): number {
  const twoPi = 2 * Math.PI
  const d = ((((b - a + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI
  return a + d * t
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: lerpAngle(a.yaw, b.yaw, t) }
}