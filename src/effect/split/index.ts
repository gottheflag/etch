/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Split effects: cut a shape into pieces (slices, rings, stripes, shards,
 * triangles). Every piece is an exact part of the shape, and without a gap
 * the pieces fill it with no overlap.
 */

export { splitRadial } from "./radial.js";
export { splitRings } from "./rings.js";
export { splitStripes } from "./stripes.js";
export { shatter } from "./shatter.js";
export { lowPoly } from "./low-poly.js";
export type {
	SplitRadialOptions,
	SplitRingsOptions,
	SplitStripesOptions,
	ShatterOptions,
	LowPolyOptions
} from "./options.js";
export type {
	RadialPiece,
	RingPiece,
	StripePiece,
	ShatterPiece,
	LowPolyPiece
} from "./types.js";
