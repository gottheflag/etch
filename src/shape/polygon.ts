/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import type { CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { DEG, chain } from "./curves.js";

/**
 * Regular polygon with `sides` vertices; the first vertex points up (rotated by
 * `rotation` degrees).
 */
export function polygonPath(
	cx: number,
	cy: number,
	radius: number,
	sides: number,
	rotation = 0
): CurvePath {
	const n = Math.max(3, Math.floor(sides));
	const pts: Vector[] = [];

	for (let i = 0; i < n; i++) {
		const a = (rotation - 90) * DEG + (i / n) * Math.PI * 2;

		pts.push({
			x: cx + radius * Math.cos(a),
			y: cy + radius * Math.sin(a)
		});
	}

	return [ chain(pts.map((p, i) => lineCurve(p, pts[ (i + 1) % n ])), true) ];
}
