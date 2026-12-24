/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Overlap measurement between filled shapes (see `collisions.ts` for
 * pairwise detection).
 *
 * Areas come from the exact boolean intersection (no rasterising), and
 * every ratio names its denominator, so "how much of A is covered" is never
 * confused with "how much of B" or with intersection over union.
 */

import { area } from "../geometry/measure/area.js";
import { intersect, unite } from "./operations/shape-modes.js";
import type { OperandInput, Overlap } from "./types.js";
import type { PathfinderOptions } from "./options.js";

/**
 * How much two filled shapes overlap: the exact intersection area and its
 * ratio to each shape and to their union.
 */
export function overlap(
	a: OperandInput,
	b: OperandInput,
	options: PathfinderOptions = {}
): Overlap {
	const areaA = Math.abs(area(unite([ a ], options)));
	const areaB = Math.abs(area(unite([ b ], options)));
	const inter = Math.abs(area(intersect([ a, b ], options)));
	const union = areaA + areaB - inter;

	return {
		areaA,
		areaB,
		intersection: inter,
		union,
		ofA: areaA > 0 ? inter / areaA : 0,
		ofB: areaB > 0 ? inter / areaB : 0,
		iou: union > 0 ? inter / union : 0
	};
}
