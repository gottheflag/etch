/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Affine transforms: matrices, SVG `transform` parsing, and exact path
 * transformation.
 */

export {
	identityMatrix,
	multiplyMatrix,
	composeMatrices,
	invertMatrix,
	translation,
	aboutOrigin,
	scaling,
	rotation,
	skewing,
	reflection,
	transformPoint,
	transformPath,
	decomposeMatrix,
	composeParts,
	parseTransform,
	formatTransform
} from "./matrix/index.js";
export type { Matrix, MatrixParts } from "./matrix/index.js";
export { warpPath } from "./warp.js";
export type { WarpOptions } from "./options.js";
export {
	envelope,
	meshWarp,
	latticeGrid,
	freeFormDeform,
	homography,
	perspective,
	bendAlongPath,
	twist,
	taper,
	inflate,
	wave,
	ripple,
	polarWarp,
	fromPolar
} from "./deform/index.js";
export type {
	DeformOptions,
	CubicEdge,
	Envelope,
	BendOptions,
	TwistOptions,
	TaperOptions,
	InflateOptions,
	WaveOptions,
	RippleOptions,
	PolarOptions,
	FromPolarOptions
} from "./deform/index.js";
export { morph, blend } from "./morph/index.js";
export type { MorphOptions } from "./morph/index.js";
