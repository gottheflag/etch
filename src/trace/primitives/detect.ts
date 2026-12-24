/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Primitive } from "../../geometry/recognize/types.js";
import { fitEllipse } from "./ellipse.js";
import { fitPolygon } from "./polygon.js";
import { fitRect } from "./rect.js";

/**
 * The best primitive for a closed loop: ellipse (circle), rectangle, then
 * polygon; `null` when none fits within `tol`.
 */
export function detectPrimitive(
	points: readonly Vector[],
	tol: number,
	maxSides = 12
): Primitive | null {
	return fitEllipse(points, tol)
		?? fitRect(points, tol)
		?? fitPolygon(points, tol, maxSides);
}
