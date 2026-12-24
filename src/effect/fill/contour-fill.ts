/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { offsetPath } from "../../edit/offset.js";
import type { CurvePath } from "../../geometry/types.js";
import type { OperandInput } from "../../pathfinder/types.js";
import { regionOf } from "../region.js";
import type { ContourFillOptions } from "./options.js";

/**
 * **Contour Fill**: fill a shape with rings that follow its outline, each
 * `spacing` further inside (closed paths, to be stroked), until the shape
 * is used up. Rings split where the shape narrows, like contour lines.
 *
 * @throws RangeError when `spacing` is not positive.
 */
export function contourFill(
	shape: OperandInput,
	options: ContourFillOptions
): CurvePath {
	const { spacing, join = "round", outline = false, limit = Infinity, ...rest } = options;

	if (!(spacing > 0)) {
		throw new RangeError("contourFill: spacing must be positive");
	}

	const region = regionOf(shape, rest);

	if (!region) {
		return [];
	}

	const out: CurvePath = outline ? region.path.slice() : [];
	let current = region.path;
	let rings = 0;

	// Each ring is the previous one moved in by `spacing` (for round
	// corners this equals one inset by the whole distance).
	while (rings < limit) {
		current = offsetPath(current, -spacing, { join });

		if (current.length === 0) {
			break;
		}

		out.push(...current);
		rings++;
	}

	return out;
}
