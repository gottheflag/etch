/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../../geometry/convert/make.js";
import type { CurvePath } from "../../geometry/types.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { boxCorners } from "../polygon.js";
import { regionOf } from "../region.js";
import { clipInside } from "./clip.js";
import type { CrossHatchOptions, HatchOptions } from "./options.js";

const DEG = Math.PI / 180;

/**
 * **Hatch**: fill a shape with parallel lines `spacing` apart, clipped
 * exactly to it (open paths, to be stroked). Lines are placed on a fixed
 * grid across their direction (shifted by `offset`), so neighbouring shapes
 * hatched alike line up.
 *
 * @throws RangeError when `spacing` is not positive.
 */
export function hatch(shape: OperandInput, options: HatchOptions): CurvePath {
	const { spacing, angle = 45, offset = 0, alternate = true, ...rest } = options;

	if (!(spacing > 0)) {
		throw new RangeError("hatch: spacing must be positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	const u = {
		x: Math.cos(angle * DEG),
		y: Math.sin(angle * DEG)
	};

	const n = {
		x: -u.y,
		y: u.x
	};

	const corners = boxCorners(region.box, 1);
	const across = corners.map(p => p.x * n.x + p.y * n.y);
	const along = corners.map(p => p.x * u.x + p.y * u.y);
	const a0 = Math.min(...along);
	const a1 = Math.max(...along);
	const first = Math.ceil((Math.min(...across) - offset) / spacing);
	const last = Math.floor((Math.max(...across) - offset) / spacing);
	const lines: CurvePath = [];

	for (let k = first; k <= last; k++) {
		const t = offset + k * spacing;

		const at = (s: number) => ({
			x: u.x * s + n.x * t,
			y: u.y * s + n.y * t
		});

		const backwards = alternate && (k - first) % 2 === 1;
		const a = at(backwards ? a1 : a0);
		const b = at(backwards ? a0 : a1);

		lines.push({
			start: a,
			closed: false,
			curves: [ lineCurve(a, b) ]
		});
	}

	return clipInside(lines, region.path);
}

/**
 * **Cross Hatch**: {@link hatch} in several directions (two crossing layers
 * by default), one after the other.
 *
 * @throws RangeError when `spacing` is not positive.
 */
export function crossHatch(
	shape: OperandInput,
	options: CrossHatchOptions
): CurvePath {
	const { angles = [ 45, -45 ], ...rest } = options;

	return angles.flatMap(angle => hatch(shape, {
		...rest,
		angle
	}));
}
