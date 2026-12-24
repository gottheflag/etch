/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { pointAt } from "../geometry/curve/evaluate.js";
import { bounds } from "../geometry/measure/bounds.js";
import type { CurvePath } from "../geometry/types.js";
import { NONE } from "../pathfinder/coverage.js";
import { run } from "../pathfinder/operations/run.js";
import type { PathfinderOptions } from "../pathfinder/options.js";
import type { OperandInput } from "../pathfinder/types.js";
import { transformPath } from "../transform/matrix/apply.js";
import type { Vector } from "../types.js";
import type { Region } from "./types.js";

/**
 * The filled region of `shape`, or `null` when it is empty. Every effect
 * works on this region, so open subpaths are closed and overlaps are
 * resolved by the fill rule first.
 */
export function regionOf(
	shape: OperandInput,
	options: PathfinderOptions = {}
): Region | null {
	const path = run(
		[ shape ],
		options,
		m => m !== NONE
	);

	const box = bounds(path);

	if (path.length === 0 || !box) {
		return null;
	}

	return {
		path,
		box
	};
}

/**
 * Distance from `c` to the farthest point of a path (sampled densely, then
 * raised by 0.1 % so it never falls short).
 */
export function farthestDistance(path: CurvePath, c: Vector): number {
	let best = 0;

	for (const contour of path) {
		best = Math.max(
			best,
			Math.hypot(contour.start.x - c.x, contour.start.y - c.y)
		);

		for (const curve of contour.curves) {
			for (let k = 1; k <= 32; k++) {
				const p = pointAt(curve, k / 32);

				best = Math.max(best, Math.hypot(p.x - c.x, p.y - c.y));
			}
		}
	}

	return best * 1.001;
}

/**
 * Exact range `[min, max]` of `p · direction` over a path (`direction` a
 * unit vector): the path's extent along that direction.
 */
export function extentAlong(
	path: CurvePath,
	direction: Vector
): [ number, number ] {
	// Rotate the direction onto x and read the exact bounds.
	const m = {
		a: direction.x,
		b: -direction.y,
		c: direction.y,
		d: direction.x,
		e: 0,
		f: 0
	};

	const box = bounds(transformPath(path, m));

	return box ? [ box.x, box.x + box.width ] : [ 0, 0 ];
}
