/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath, Box } from "../geometry/types.js";
import type { Vector } from "../types.js";

/** A shape's filled region (clean, no overlaps) and its bounds. */
export interface Region {
	path: CurvePath;
	box: Box;
}

/** A point on a contour with its unit tangent. */
export interface ContourSample {
	point: Vector;
	tangent: Vector;
	/** Arc length from the contour's start. */
	length: number;
}
