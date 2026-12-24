/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

export {
	pointAt,
	derivativeAt,
	secondDerivativeAt,
	curvatureAt,
	tangentAt,
	normalAt
} from "./evaluate.js";
export { splitCurve, subCurve, reverseCurve } from "./split.js";
export { curveLength, curveParamAtLength } from "./length.js";
export { coefficients, cubicRoots } from "./roots.js";
export { extrema, monotoneBreaks } from "./extrema.js";
export { curveBounds, curveControlBounds } from "./bounds.js";
export { isFlat, isStraight } from "./flatness.js";
export { nearestOnCurve } from "./nearest.js";
