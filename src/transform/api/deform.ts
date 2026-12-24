/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type { Vector } from "../../types.js";
import { type Envelope } from "../deform/types.js";
import {
	type DeformOptions,
	type BendOptions,
	type TwistOptions,
	type TaperOptions,
	type InflateOptions,
	type WaveOptions,
	type RippleOptions
} from "../deform/options.js";
import {
	type PolarOptions,
	type FromPolarOptions
} from "../deform/polar/options.js";
import { bendAlongPath as bendAlongPathCurves } from "../deform/bend.js";
import { envelope as envelopeCurves } from "../deform/envelope.js";
import { freeFormDeform as freeFormDeformCurves } from "../deform/free-form.js";
import { meshWarp as meshWarpCurves } from "../deform/mesh/warp.js";
import { perspective as perspectiveCurves } from "../deform/perspective/warp.js";
import { polarWarp as polarWarpCurves } from "../deform/polar/warp.js";
import { fromPolar as fromPolarCurves } from "../deform/polar/inverse.js";
import { inflate as inflateCurves } from "../deform/inflate.js";
import { ripple as rippleCurves } from "../deform/ripple.js";
import { taper as taperCurves } from "../deform/taper.js";
import { twist as twistCurves } from "../deform/twist.js";
import { wave as waveCurves } from "../deform/wave.js";
import type { WarpOptions } from "../options.js";
import { warpPath } from "../warp.js";

/**
 * Deform a path with any point mapping (Path Deformation: envelopes, bends,
 * fisheyes). The result stays made of curves within `tolerance` of the
 * exact image, instead of being flattened to lines.
 *
 * @example
 * ```ts
 * Transform.warp(path, p => ({ x: p.x, y: p.y + 10 * Math.sin(p.x / 20) }));
 * ```
 */
export function warp(
	path: PathInput,
	map: (p: Vector) => Vector,
	options: WarpOptions = {}
): Path {
	return Path.fromCurves(warpPath(path, map, options));
}

/**
 * **Envelope Distortion**: fit the path's bounding box into a shape bounded
 * by four cubic edges (a Coons patch).
 *
 * @example
 * ```ts
 * // Arch the top edge upwards by 30 units.
 * Transform.envelope(path, {
 *   top: [ { x: 0, y: 0 }, { x: 33, y: -30 }, { x: 66, y: -30 }, { x: 100, y: 0 } ],
 *   right: [ { x: 100, y: 0 }, { x: 100, y: 33 }, { x: 100, y: 66 }, { x: 100, y: 100 } ],
 *   bottom: [ { x: 0, y: 100 }, { x: 33, y: 100 }, { x: 66, y: 100 }, { x: 100, y: 100 } ],
 *   left: [ { x: 0, y: 0 }, { x: 0, y: 33 }, { x: 0, y: 66 }, { x: 0, y: 100 } ]
 * });
 * ```
 */
export function envelope(
	path: PathInput,
	edges: Envelope,
	options: DeformOptions = {}
): Path {
	return Path.fromCurves(envelopeCurves(path, edges, options));
}

/**
 * **Mesh Warp**: move the evenly spaced points of a grid over the bounding box
 * to `grid`; smooth (bicubic) in between. Start from {@link latticeGrid}.
 */
export function meshWarp(
	path: PathInput,
	grid: readonly (readonly Vector[])[],
	options: DeformOptions = {}
): Path {
	return Path.fromCurves(meshWarpCurves(path, grid, options));
}

/**
 * **Free-form Deformation**: a Bernstein lattice of control points over the
 * bounding box. Start from {@link latticeGrid}.
 */
export function freeFormDeform(
	path: PathInput,
	lattice: readonly (readonly Vector[])[],
	options: DeformOptions = {}
): Path {
	return Path.fromCurves(freeFormDeformCurves(path, lattice, options));
}

/**
 * **Perspective**: move the bounding box's corners (top-left, top-right,
 * bottom-right, bottom-left). Lines stay lines.
 */
export function perspective(
	path: PathInput,
	corners: readonly [ Vector, Vector, Vector, Vector ],
	options: DeformOptions = {}
): Path {
	return Path.fromCurves(perspectiveCurves(path, corners, options));
}

/**
 * **Bend Along Path**: the path's x runs along `spine`, its height becomes the
 * distance from it.
 */
export function bend(
	path: PathInput,
	spine: PathInput,
	options: BendOptions = {}
): Path {
	return Path.fromCurves(bendAlongPathCurves(path, spine, options));
}

/**
 * **Twist**: rotate by `degrees` at the centre, fading out at the radius of
 * influence.
 */
export function twist(
	path: PathInput,
	degrees: number,
	options: TwistOptions = {}
): Path {
	return Path.fromCurves(twistCurves(path, degrees, options));
}

/** **Taper**: scale across an axis, linearly from `start` to `end` along it. */
export function taper(path: PathInput, options: TaperOptions = {}): Path {
	return Path.fromCurves(taperCurves(path, options));
}

/**
 * **Inflate / Deflate**: bulge out (`amount > 0`) or pinch in (`amount < 0`)
 * around a centre.
 */
export function inflate(
	path: PathInput,
	amount: number,
	options: InflateOptions = {}
): Path {
	return Path.fromCurves(inflateCurves(path, amount, options));
}

/** **Wave**: displace across an axis by a sine running along it. */
export function wave(path: PathInput, options: WaveOptions): Path {
	return Path.fromCurves(waveCurves(path, options));
}

/** **Ripple**: concentric waves around a centre. */
export function ripple(path: PathInput, options: RippleOptions): Path {
	return Path.fromCurves(rippleCurves(path, options));
}

/** **Polar**: wrap the bounding box around a centre (x → angle, y → radius). */
export function polar(path: PathInput, options: PolarOptions = {}): Path {
	return Path.fromCurves(polarWarpCurves(path, options));
}

/** The inverse of {@link polar}: unwrap a ring section into a rectangle. */
export function fromPolar(path: PathInput, options: FromPolarOptions): Path {
	return Path.fromCurves(fromPolarCurves(path, options));
}
