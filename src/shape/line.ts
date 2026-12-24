/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import type { CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";

/** Straight line from `a` to `b`. */
export function linePath(a: Vector, b: Vector): CurvePath {
	return [ { start: { ...a }, curves: [ lineCurve(a, b) ], closed: false } ];
}
