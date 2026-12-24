/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { dedupe, fitRange } from "./least-squares.js";
import { unit } from "../../math/vector.js";

/**
 * Fit a chain of cubics through `points` with the given unit end tangents
 * (`t1` leaving the first point, `t2` pointing back into the last point).
 */
export function fitWithTangents(
	points: readonly Vector[],
	t1: Vector,
	t2: Vector,
	tolerance: number
): Curve[] {
	const pts = dedupe(points);

	if (pts.length < 2) {
		return [];
	}

	const out: Curve[] = [];

	fitRange(pts, unit(t1), unit(t2), tolerance, out, 0);

	for (let i = 1; i < out.length; i++) {
		out[ i ].p0 = out[ i - 1 ].p3;
	}

	return out;
}
