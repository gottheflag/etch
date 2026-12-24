/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { arrange } from "../arrangement/arrange.js";
import { top } from "../coverage.js";
import { link } from "../link/loops.js";
import { select } from "../link/select.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput } from "../types.js";
import { done } from "./run.js";

/**
 * Pathfinder **Trim**: remove the hidden part of every operand (paint order:
 * later operands are on top). Returns one path per operand, in input order;
 * fully hidden operands give an empty path.
 */
export function trim(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath[] {
	if (operands.length === 0) {
		return [];
	}

	const arr = arrange(operands, options);

	return done(
		arr,
		options,
		operands.map((_, i) => link(select(arr, m => top(m) === i), arr))
	);
}
