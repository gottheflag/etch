/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Path editing primitives for building tools: anchors (add, delete,
 * convert), scissors, join, reverse, close, flatten, simplify, curve fitting
 * (pencil), Offset Path and Round Corners.
 */

export { splitAt, insertAnchor } from "./split-at.js";
export { cutAt } from "./cut-at.js";
export { reverseContour, reversePath } from "./reverse.js";
export { closePath } from "./close.js";
export { joinContours } from "./join-contours.js";
export type {
	AnchorKind,
	FlatPolyline,
	RemoveAnchorsResult,
	Sample,
	CornerKind
} from "./types.js";
export { convertAnchor } from "./convert-anchor.js";
export { removeAnchor } from "./remove-anchor.js";
export { flatten } from "./flatten.js";
export type {
	SimplifyOptions,
	CleanOptions,
	OffsetOptions,
	SmoothOptions,
	NormalizeOptions,
	AutoSmoothOptions,
	ReconstructOptions,
	JoinOptions,
	ExtendOptions,
	SubdivideOptions,
	ResampleOptions,
	FairOptions,
	CornerOptions
} from "./options.js";
export { simplify } from "./simplify.js";
export { cleanPath } from "./clean.js";
export { offsetPath } from "./offset.js";
export { roundCorners } from "./round-corners.js";
export { fitCurve, fitSingleCubic, fitWithTangents } from "./fit/index.js";
export type { FitOptions } from "./fit/index.js";
export { smoothJoints } from "./smooth.js";
export { normalizePath } from "./normalize.js";
export { autoSmooth } from "./auto-smooth.js";
export { removeAnchors } from "./remove-anchors.js";
export { reconstruct } from "./reconstruct.js";
export { joinSmooth } from "./join.js";
export { extendPath } from "./extend.js";
export { trimAt } from "./trim.js";
export { subdivide } from "./subdivide.js";
export { resample } from "./resample.js";
export { fair } from "./fair.js";
export { shapeCorners } from "./corners.js";
