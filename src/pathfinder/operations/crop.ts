/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { arrange } from "../arrangement/arrange.js";
import { all, has, top } from "../coverage.js";
import { link } from "../link/loops.js";
import { select } from "../link/select.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput } from "../types.js";
import { done } from "./run.js";

/**
 * Pathfinder **Crop**: the topmost operand (last) is the crop shape; every
 * other operand is clipped to it. Returns one path per operand below the top,
 * already trimmed of what operands above it hide.
 */
export function crop(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath[] {
	if (operands.length < 2) {
		return [];
	}

	const arr = arrange(operands, options);
	const crop = operands.length - 1;
	const below = all(crop);

	// Inside the crop shape, operand `i` is visible where it is the topmost of
	// the others.
	return done(
		arr,
		options,
		operands.slice(0, crop).map((_, i) => link(
			select(arr, m => has(m, crop) && top(m & below) === i),
			arr
		))
	);
}
