/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { subtract } from "../../pathfinder/operations/shape-modes.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { regionOf } from "../region.js";
import type { LongShadowOptions } from "./options.js";
import { sweepRegion } from "./sweep-region.js";

const DEG = Math.PI / 180;

/**
 * **Long Shadow**: the flat-design shadow a shape casts in one direction,
 * the exact area it sweeps when moved `length` along `angle`. By default
 * the shape's own area is left out, so the shadow can sit behind it at
 * any opacity.
 *
 * @throws RangeError when `length` is negative.
 */
export function longShadow(
	shape: OperandInput,
	options: LongShadowOptions
): CurvePath {
	const { length, angle = 45, withShape = false, ...rest } = options;

	if (!(length >= 0)) {
		throw new RangeError("longShadow: length must be zero or positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	if (length === 0) {
		return withShape ? region.path : [];
	}

	const v = {
		x: Math.cos(angle * DEG) * length,
		y: Math.sin(angle * DEG) * length
	};

	const swept = sweepRegion(region.path, v, rest);

	return withShape
		? swept
		: subtract(swept, [ region.path ], { tolerance: rest.tolerance });
}
