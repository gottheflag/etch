/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import type { FillRule } from "../../geometry/types.js";
import { arrange } from "../arrangement/arrange.js";
import { linkTraced } from "../link/traced.js";
import { select } from "../link/select.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput, Coverage, Arrangement } from "../types.js";

export function run(
	operands: readonly OperandInput[],
	options: PathfinderOptions,
	inside: (mask: Coverage) => boolean
): CurvePath {
	if (operands.length === 0) {
		return [];
	}

	const arr = arrange(operands, options);

	return done(
		arr,
		options,
		linkTraced(select(arr, inside), arr, options.provenance)
	);
}

/** Hand the diagnostics to `options.report` once the result is built. */
export function done<T>(
	arr: Arrangement,
	options: PathfinderOptions,
	result: T
): T {
	options.report?.({ ...arr.report });

	return result;
}

/**
 * The fill rule each operation result is valid under (both, since contours
 * never overlap).
 */
export const RESULT_FILL_RULE: FillRule = "nonzero";

export function isPathList(x: readonly unknown[]): boolean {
	// A Segment[] or Contour[] is a single path, not a list of operands.
	if (x.length === 0) {
		return false;
	}

	const f = x[ 0 ] as Record<string, unknown>;

	return typeof f === "object"
		&& f !== null
		&& ("command" in f || "points" in f || "curves" in f);
}
