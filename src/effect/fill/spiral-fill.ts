/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { cubicCurve } from "../../geometry/convert/make.js";
import type { Curve, CurvePath } from "../../geometry/types.js";
import type { OperandInput } from "../../pathfinder/types.js";
import type { Vector } from "../../types.js";
import { farthestDistance, regionOf } from "../region.js";
import { clipInside } from "./clip.js";
import type { SpiralFillOptions } from "./options.js";

const DEG = Math.PI / 180;

/** Angle covered by each cubic of the spiral. */
const STEP = Math.PI / 4;

/**
 * **Spiral Fill**: fill a shape with an Archimedean spiral whose turns are
 * `spacing` apart, clipped to the shape (open paths, to be stroked). The
 * spiral is drawn as smooth cubics, an eighth of a turn each.
 *
 * @throws RangeError when `spacing` is not positive.
 */
export function spiralFill(
	shape: OperandInput,
	options: SpiralFillOptions
): CurvePath {
	const { spacing, center, angle = 0, clockwise = true, ...rest } = options;

	if (!(spacing > 0)) {
		throw new RangeError("spiralFill: spacing must be positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	const c = center ?? {
		x: region.box.x + region.box.width / 2,
		y: region.box.y + region.box.height / 2
	};

	const reach = farthestDistance(region.path, c) + spacing;
	const b = spacing / (2 * Math.PI);
	const dir = clockwise ? 1 : -1;
	const a0 = angle * DEG;

	// Point and derivative (per radian of turn) at turn `th`.
	const at = (th: number): [ Vector, Vector ] => {
		const r = b * th;
		const a = a0 + dir * th;
		const cos = Math.cos(a);
		const sin = Math.sin(a);

		return [
			{
				x: c.x + r * cos,
				y: c.y + r * sin
			},
			{
				x: b * cos - r * sin * dir,
				y: b * sin + r * cos * dir
			}
		];
	};

	const curves: Curve[] = [];
	const end = reach / b;

	for (let th = 0; th < end; th += STEP) {
		const [ p0, d0 ] = at(th);
		const [ p3, d1 ] = at(th + STEP);

		curves.push(cubicCurve(
			p0,
			{
				x: p0.x + (d0.x * STEP) / 3,
				y: p0.y + (d0.y * STEP) / 3
			},
			{
				x: p3.x - (d1.x * STEP) / 3,
				y: p3.y - (d1.y * STEP) / 3
			},
			p3
		));
	}

	return clipInside(
		[
			{
				start: curves[ 0 ].p0,
				closed: false,
				curves
			}
		],
		region.path
	);
}
