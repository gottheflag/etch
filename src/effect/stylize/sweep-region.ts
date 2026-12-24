/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { reverseContour } from "../../edit/reverse.js";
import { contourArea } from "../../geometry/measure/area.js";
import { unite } from "../../pathfinder/operations/shape-modes.js";
import type { PathfinderOptions } from "../../pathfinder/options.js";
import type { Vector } from "../../types.js";
import { sweepRibbons, translateCurve } from "./sweep.js";

/** A path moved by `v`. */
export function translatePath(path: CurvePath, v: Vector): CurvePath {
	return path.map(c => ({
		start: {
			x: c.start.x + v.x,
			y: c.start.y + v.y
		},
		closed: c.closed,
		curves: c.curves.map(curve => translateCurve(curve, v))
	}));
}

/** Every ribbon swept by the outline of `region` moving along `v`. */
export function outlineRibbons(region: CurvePath, v: Vector): CurvePath[] {
	const len = Math.hypot(v.x, v.y);

	return region.flatMap(contour => contour.curves.flatMap(curve => {
		// A straight piece running along `v` sweeps no area.
		if (curve.line) {
			const cross = (curve.p3.x - curve.p0.x) * v.y - (curve.p3.y - curve.p0.y) * v.x;

			if (Math.abs(cross) <= 1e-12 * len * (Math.abs(curve.p3.x - curve.p0.x)
				+ Math.abs(curve.p3.y - curve.p0.y)
				+ 1)) {
				return [];
			}
		}

		return sweepRibbons(curve, v).map(ribbon => [ ribbon ]);
	}));
}

/**
 * The area `region` covers while moving along `v` (its Minkowski sum with
 * the segment `[0, v]`): the shape, the moved shape and every ribbon its
 * outline sweeps, united. Exact: curves and arcs are kept. The ribbons are
 * turned the same way round and passed as one nonzero operand, so however
 * many there are, the union has three operands.
 */
export function sweepRegion(
	region: CurvePath,
	v: Vector,
	options: PathfinderOptions = {}
): CurvePath {
	const ribbons = outlineRibbons(region, v).map(([ ribbon ]) => contourArea(ribbon) < 0
		? reverseContour(ribbon)
		: ribbon);

	return unite(
		[
			region,
			translatePath(region, v),
			{
				path: ribbons,
				fillRule: "nonzero"
			}
		],
		{ tolerance: options.tolerance }
	);
}
