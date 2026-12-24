/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Effects on plain data: split, distort, fill, stylize and repeat. Every
 * effect is deterministic (random ones take a `seed`) and exact where the
 * geometry allows it.
 */

export {
	splitRadial,
	splitRings,
	splitStripes,
	shatter,
	lowPoly
} from "./split/index.js";
export type {
	SplitRadialOptions,
	SplitRingsOptions,
	SplitStripesOptions,
	ShatterOptions,
	LowPolyOptions,
	RadialPiece,
	RingPiece,
	StripePiece,
	ShatterPiece,
	LowPolyPiece
} from "./split/index.js";
export { zigZag, roughen, puckerBloat, scallop } from "./distort/index.js";
export type {
	PointStyle,
	ZigZagOptions,
	RoughenOptions,
	PuckerBloatOptions,
	ScallopOptions
} from "./distort/index.js";
export {
	hatch,
	crossHatch,
	contourFill,
	spiralFill,
	stipple,
	dots
} from "./fill/index.js";
export type {
	HatchOptions,
	CrossHatchOptions,
	ContourFillOptions,
	SpiralFillOptions,
	StippleOptions
} from "./fill/index.js";
export { longShadow, extrude, multiOutline } from "./stylize/index.js";
export type {
	LongShadowOptions,
	ExtrudeOptions,
	MultiOutlineOptions,
	Extrusion,
	OutlineRing
} from "./stylize/index.js";
export {
	repeatRadial,
	repeatGrid,
	repeatMirror,
	scatter
} from "./repeat/index.js";
export type {
	RepeatRadialOptions,
	RepeatGridOptions,
	RepeatMirrorOptions,
	ScatterOptions,
	RepeatCopy,
	GridCopy
} from "./repeat/index.js";
