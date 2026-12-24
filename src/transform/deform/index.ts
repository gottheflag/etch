/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Deformations: envelopes (Coons patches), mesh warps, perspective, bend
 * along a path, twist, taper, inflate, waves and ripples, free-form
 * deformation lattices, polar mappings.
 *
 * Each is a point mapping applied with {@link warpPath}, so the result
 * stays made of curves (within `tolerance` of the exact image) instead of
 * being flattened, and straight segments stay lines where the mapping keeps
 * them straight (perspective, for one, keeps every line straight).
 *
 * Unless a function says otherwise, the deformation's frame is the path's
 * bounding box (`bounds` overrides it), with `u` running left → right and
 * `v` top → bottom over [0, 1].
 */

export type {
	DeformOptions,
	BendOptions,
	TwistOptions,
	TaperOptions,
	InflateOptions,
	WaveOptions,
	RippleOptions
} from "./options.js";
export { envelope } from "./envelope.js";
export type { CubicEdge, Envelope } from "./types.js";
export { meshWarp, latticeGrid } from "./mesh/index.js";
export { freeFormDeform } from "./free-form.js";
export { homography, perspective } from "./perspective/index.js";
export { bendAlongPath } from "./bend.js";
export { twist } from "./twist.js";
export { taper } from "./taper.js";
export { inflate } from "./inflate.js";
export { wave } from "./wave.js";
export { ripple } from "./ripple.js";
export { polarWarp, fromPolar } from "./polar/index.js";
export type { PolarOptions, FromPolarOptions } from "./polar/index.js";
