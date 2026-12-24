/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * `Effect`: split, distort, fill, stylize and repeat shapes. Functions take
 * any path input and return {@link Path} objects (inside pieces and copies
 * that keep their metadata).
 */

export {
	splitRadial,
	splitRings,
	splitStripes,
	shatter,
	lowPoly
} from "./split.js";
export { zigZag, roughen, puckerBloat, scallop } from "./distort.js";
export {
	hatch,
	crossHatch,
	contourFill,
	spiralFill,
	stipple,
	dots
} from "./fill.js";
export { longShadow, extrude, multiOutline } from "./stylize.js";
export { repeatRadial, repeatGrid, repeatMirror, scatter } from "./repeat.js";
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
	LowPolyPiece,
	PointStyle,
	ZigZagOptions,
	RoughenOptions,
	PuckerBloatOptions,
	ScallopOptions,
	HatchOptions,
	CrossHatchOptions,
	ContourFillOptions,
	SpiralFillOptions,
	StippleOptions,
	LongShadowOptions,
	ExtrudeOptions,
	MultiOutlineOptions,
	Extrusion,
	OutlineRing,
	RepeatRadialOptions,
	RepeatGridOptions,
	RepeatMirrorOptions,
	ScatterOptions,
	RepeatCopy,
	GridCopy
} from "../index.js";
