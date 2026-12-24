/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath } from "../geometry/types.js";

/** Close every open contour (adds a straight closing segment when needed). */
export function closePath(input: PathInput): CurvePath {
	return toCurvePath(input).map(c => ({
		start: c.start,
		curves: fillCurves(c),
		closed: true
	}));
}
