/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { controlBounds } from "../../geometry/measure/bounds.js";
import type { Curve, CurvePath, PathInput } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import type { PuckerBloatOptions } from "./options.js";

/**
 * **Pucker & Bloat**: anchors stay where they are while every handle moves
 * towards (pucker, `amount < 0`) or away from (bloat, `amount > 0`) a
 * centre, so edges cave in into points or swell into lobes. Straight
 * segments get handles at their thirds first, so polygons react too.
 */
export function puckerBloat(
	input: PathInput,
	options: PuckerBloatOptions
): CurvePath {
	const path = toCurvePath(input);
	const box = controlBounds(path);

	if (!box) {
		return [];
	}

	const c = options.center ?? {
		x: box.x + box.width / 2,
		y: box.y + box.height / 2
	};

	const k = 1 + options.amount;

	const move = (p: Vector): Vector => ({
		x: c.x + (p.x - c.x) * k,
		y: c.y + (p.y - c.y) * k
	});

	return path.map(contour => ({
		start: contour.start,
		closed: contour.closed,
		curves: contour.curves.map((curve): Curve => {
			const { p0, p3 } = curve;

			const p1 = curve.line
				? {
					x: p0.x + (p3.x - p0.x) / 3,
					y: p0.y + (p3.y - p0.y) / 3
				}
				: curve.p1;

			const p2 = curve.line
				? {
					x: p0.x + ((p3.x - p0.x) * 2) / 3,
					y: p0.y + ((p3.y - p0.y) * 2) / 3
				}
				: curve.p2;

			return {
				p0,
				p1: move(p1),
				p2: move(p2),
				p3
			};
		})
	}));
}
