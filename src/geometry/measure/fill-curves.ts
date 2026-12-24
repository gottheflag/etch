/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../convert/make.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import type { PathInput, CurvePath, CurveContour, Curve } from "../types.js";

export const asPath = (input: PathInput): CurvePath => (Array.isArray(input) && input.length > 0 && "curves" in (input[ 0 ] as object))
	? input as CurvePath
	: toCurvePath(input);

/**
 * Curves of a contour treated as a closed region: an implicit closing line is
 * added when the contour is open and its ends differ (SVG fills open subpaths
 * as if closed).
 */
export function fillCurves(c: CurveContour): Curve[] {
	if (c.curves.length === 0) {
		return [];
	}

	const last = c.curves[ c.curves.length - 1 ].p3;

	if (last.x !== c.start.x || last.y !== c.start.y) {
		return [ ...c.curves, lineCurve(last, c.start) ];
	}

	return c.curves;
}
