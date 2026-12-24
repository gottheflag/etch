/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { reverseCurve } from "../geometry/curve/split.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { CurveContour, PathInput, CurvePath } from "../geometry/types.js";

/** Reverse the drawing direction of one contour. */
export function reverseContour(c: CurveContour): CurveContour {
	const curves = (c.closed
		? fillCurves(c)
		: c.curves).map(reverseCurve).reverse();

	const start = curves.length ? curves[ 0 ].p0 : c.start;

	return {
		start: { ...start },
		curves,
		closed: c.closed
	};
}

/** Reverse every contour of a path. */
export function reversePath(input: PathInput): CurvePath {
	return toCurvePath(input).map(reverseContour);
}
