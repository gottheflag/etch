/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { orient2d } from "../../math/predicates.js";
import type { Vector } from "../../types.js";
import type { ComputeOptions } from "./options.js";
import { pointsOf } from "./polylines.js";
import type { Points } from "./types.js";

/**
 * Convex hull of points or of a path (Andrew's monotone chain, exact
 * orientation tests). Vertices in the positive orientation of `area()`
 * (clockwise on screen), without collinear points.
 */
export function convexHull(
	input: Points,
	options: ComputeOptions = {}
): Vector[] {
	const pts = pointsOf(
		input,
		options.tolerance
	).sort((a, b) => a.x - b.x || a.y - b.y);

	const unique = pts.filter((p, i) => i === 0
		|| p.x !== pts[ i - 1 ].x
		|| p.y !== pts[ i - 1 ].y);

	if (unique.length < 3) {
		return unique;
	}

	const half = (list: Vector[]) => {
		const out: Vector[] = [];

		for (const p of list) {
			while (out.length >= 2
				&& orient2d(
					out[ out.length - 2 ],
					out[ out.length - 1 ],
					p
				) <= 0) {
				out.pop();
			}

			out.push(p);
		}

		out.pop();

		return out;
	};

	return [ ...half(unique), ...half(unique.slice().reverse()) ];
}
