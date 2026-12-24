/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Transform: affine transforms of paths, and the matrices behind them.
 *
 * Transforms are exact: arcs and curves are transformed as curves, never
 * flattened.
 *
 * @example
 * import { Path, Transform } from "@gottheflag/etch";
 *
 * const path = Path.parse("M0 0 H10 V10 H0 Z");
 * Transform.rotate(path, 45, { x: 5, y: 5 });
 * Transform.apply(path, Transform.parse("translate(10 0) scale(2)"));
 *
 * @module
 */

export { apply, translate, rotate, scale, skew, reflect } from "./affine.js";
export {
	warp,
	envelope,
	meshWarp,
	freeFormDeform,
	perspective,
	bend,
	twist,
	taper,
	inflate,
	wave,
	ripple,
	polar,
	fromPolar
} from "./deform.js";
export { morph, blend } from "./morph.js";
export {
	identityMatrix as identity,
	multiplyMatrix as multiply,
	composeMatrices as compose,
	invertMatrix as invert,
	translation,
	rotation,
	scaling,
	skewing,
	reflection,
	aboutOrigin,
	transformPoint as applyToPoint,
	decomposeMatrix as decompose,
	composeParts as fromParts,
	parseTransform as parse,
	formatTransform as format
} from "../matrix/index.js";
export type { Matrix, MatrixParts } from "../matrix/index.js";
export type { WarpOptions } from "../options.js";
export { latticeGrid, homography } from "../deform/index.js";
export type {
	BendOptions,
	CubicEdge,
	DeformOptions,
	Envelope,
	FromPolarOptions,
	InflateOptions,
	PolarOptions,
	RippleOptions,
	TaperOptions,
	TwistOptions,
	WaveOptions
} from "../deform/index.js";
export type { MorphOptions } from "../morph/options.js";
