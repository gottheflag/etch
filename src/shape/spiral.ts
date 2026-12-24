/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath, Curve } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { DEG, arcCurves, chain } from "./curves.js";

/**
 * Spiral like Illustrator's Spiral tool: quarter-turn arcs whose radius is
 * multiplied by `decay` (0–1) each quarter, starting at `radius`.
 */
export function spiralPath(
	cx: number,
	cy: number,
	radius: number,
	decay = 0.8,
	segments = 10,
	rotation = 0
): CurvePath {
	const curves: Curve[] = [];
	let r = radius;
	let a = rotation * DEG;

	let center = {
		x: cx,
		y: cy
	};

	let start: Vector = {
		x: cx + r * Math.cos(a),
		y: cy + r * Math.sin(a)
	};

	for (let i = 0; i < segments && r > 1e-9; i++) {
		const [ c ] = arcCurves(center, r, r, a, a + Math.PI / 2);

		c.p0 = start;
		curves.push(c);

		// Next arc: shrink radius and move the centre along the end direction
		// so the curve stays tangent.
		const nr = r * decay;

		const dir = {
			x: Math.cos(a + Math.PI / 2),
			y: Math.sin(a + Math.PI / 2)
		};

		center = {
			x: center.x + dir.x * (r - nr),
			y: center.y + dir.y * (r - nr)
		};
		start = c.p3;
		r = nr;
		a += Math.PI / 2;
	}

	return [ chain(curves, false) ];
}
