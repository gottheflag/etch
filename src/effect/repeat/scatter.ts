/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import {
	pathLength,
	pointAtLength,
	tangentAtLength
} from "../../geometry/measure/length.js";
import type { PathInput } from "../../geometry/types.js";
import { createRandom } from "../../math/random.js";
import { transformPath } from "../../transform/matrix/apply.js";
import { composeMatrices } from "../../transform/matrix/compose.js";
import {
	rotation,
	scaling,
	translation
} from "../../transform/matrix/create.js";
import type { Vector } from "../../types.js";
import { poissonPointsInside, randomPointsInside } from "../points.js";
import { regionOf } from "../region.js";
import { framed } from "./center.js";
import type { ScatterOptions } from "./options.js";
import type { RepeatCopy } from "./types.js";

/**
 * **Scatter**: copies of a shape spread along a path or inside another
 * shape, each with its own (seeded) scale and rotation in the given
 * ranges, like a scatter brush or a spray of symbols. Copies are centred on
 * their positions.
 *
 * @throws RangeError when `count` is not a positive integer or neither
 * `along` nor `inside` is given.
 */
export function scatter(
	input: PathInput,
	options: ScatterOptions
): RepeatCopy[] {
	const {
		count,
		along,
		inside,
		spacing,
		jitter = 0,
		scale = 1,
		rotation: turn = 0,
		align = false,
		seed = 1
	} = options;

	if (!Number.isInteger(count) || count < 1) {
		throw new RangeError(`scatter: count must be a positive integer (got ${count})`);
	}

	if (!along && !inside) {
		throw new RangeError("scatter: give a path to scatter `along` or a shape to scatter `inside`");
	}

	const shape = framed(input);

	if (!shape) {
		return [];
	}

	const random = createRandom(seed);

	const pick = (v: number | readonly [ number, number ]) => typeof v === "number"
		? v
		: v[ 0 ] + (v[ 1 ] - v[ 0 ]) * random();

	// Positions (and the direction there, along a path).
	const places: Array<{ at: Vector; angle: number }> = [];

	if (along) {
		const path = toCurvePath(along);
		const total = pathLength(path);
		const step = total / count;

		for (let i = 0; i < count; i++) {
			const s = Math.min(
				total,
				Math.max(0, (i + 0.5 + jitter * (random() - 0.5)) * step)
			);

			const at = pointAtLength(path, s);
			const t = tangentAtLength(path, s);

			if (at) {
				places.push({
					at,
					angle: t ? (Math.atan2(t.y, t.x) * 180) / Math.PI : 0
				});
			}
		}
	} else if (inside) {
		const region = regionOf(inside);

		if (region) {
			const points = spacing !== undefined
				? poissonPointsInside(
					region.path,
					region.box,
					spacing,
					seed,
					{ limit: count }
				)
				: randomPointsInside(region.path, region.box, count, seed);

			for (const at of points) {
				places.push({
					at,
					angle: 0
				});
			}
		}
	}

	const sc = shape.center;

	return places.map((place, index) => {
		const k = pick(scale);
		const angle = pick(turn) + (align ? place.angle : 0);

		const matrix = composeMatrices(
			translation(place.at.x - sc.x, place.at.y - sc.y),
			rotation(angle, sc),
			scaling(k, k, sc)
		);

		return {
			index,
			matrix,
			path: transformPath(shape.path, matrix)
		};
	});
}
