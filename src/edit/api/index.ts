/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Edit: change the structure of paths — anchors, contours, simplification,
 * offsetting and fitting. Every function returns a new path.
 *
 * @example
 * import { Edit, Path } from "@gottheflag/etch";
 *
 * const path = Path.parse("M0 0 C10 0 20 10 30 10 S50 20 60 20");
 * Edit.simplify(path, { tolerance: 0.5 });
 * Edit.offset(Path.parse("M0 0 H10 V10 H0 Z"), 2, { join: "round" });
 *
 * @module
 */

export {
	insertAnchor,
	removeAnchor,
	convertAnchor,
	removeAnchors
} from "./anchors.js";
export { cut, reverse, close, joinSmooth, extend, trimAt } from "./contours.js";
export {
	clean,
	repair,
	recognizeArcs,
	normalize,
	simplify
} from "./cleanup.js";
export {
	smooth,
	fit,
	autoSmooth,
	reconstruct,
	subdivide,
	fair
} from "./smoothing.js";
export { offset, roundCorners, corners } from "./shape.js";
export type { AnchorKind, FlatPolyline, Sample, CornerKind } from "../types.js";
export type {
	CleanOptions,
	OffsetOptions,
	SimplifyOptions,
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
} from "../options.js";
export type { FitOptions } from "../fit/index.js";
export type { RecognizeArcsOptions } from "../../geometry/recognize/index.js";
export type {
	PathIssue,
	ValidateOptions
} from "../../geometry/validate/index.js";
export type { PathLocation } from "../../geometry/types.js";
export { flatten } from "../flatten.js";
export { resample } from "../resample.js";
