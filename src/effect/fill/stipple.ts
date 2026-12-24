/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { circlePath } from "../../shape/ellipse.js";
import type { Vector } from "../../types.js";
import { poissonPointsInside } from "../points.js";
import { regionOf } from "../region.js";
import type { StippleOptions } from "./options.js";

/**
 * **Stipple**: evenly spread random points inside a shape, no two closer
 * than `spacing` (Poisson-disk sampling), optionally thinned by a
 * `density` function for shading. Seeded. Draw them with {@link dots} or
 * use them as positions for other shapes.
 *
 * @throws RangeError when `spacing` is not positive.
 */
export function stipple(
	shape: OperandInput,
	options: StippleOptions
): Vector[] {
	const { spacing, seed = 1, density, limit, ...rest } = options;

	if (!(spacing > 0)) {
		throw new RangeError("stipple: spacing must be positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	return poissonPointsInside(region.path, region.box, spacing, seed, {
		density,
		limit
	});
}

/** A circle of `radius` at each point, as one path (exact arcs). */
export function dots(points: readonly Vector[], radius: number): CurvePath {
	return points.flatMap(p => circlePath(p.x, p.y, radius));
}
