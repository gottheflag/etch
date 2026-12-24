/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath, PathInput } from "../../geometry/types.js";
import { NONE, all, count } from "../coverage.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput } from "../types.js";
import { run, isPathList } from "./run.js";

/**
 * Union of all operands (Pathfinder **Unite**). Overlaps and self-overlaps
 * are merged into clean outlines.
 *
 * @example
 * ```ts
 * toPathData(unite([ "M0 0H10V10H0Z", "M5 5H15V15H5Z" ]));
 * ```
 */
export function unite(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath {
	return run(operands, options, m => m !== NONE);
}

/** Region covered by every operand (Pathfinder **Intersect**). */
export function intersect(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath {
	const every = all(operands.length);

	return run(operands, options, m => m === every);
}

/**
 * `subject` minus every clip. With operands in paint order this is
 * Pathfinder **Minus Front** (see {@link minusFront}).
 */
export function subtract(
	subject: OperandInput,
	clips: OperandInput | readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath {
	const list = Array.isArray(clips) && !isPathList(clips)
		? clips as unknown as readonly OperandInput[]
		: [ clips as OperandInput ];

	return run([ subject, ...list ], options, m => m === 1n);
}

/**
 * Region covered by an odd number of operands (Pathfinder **Exclude**, XOR).
 */
export function exclude(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath {
	return run(operands, options, m => (count(m) & 1) === 1);
}

/**
 * Paint-ordered **Minus Front**: the bottom operand (first) minus all the
 * ones above it.
 */
export function minusFront(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath {
	if (operands.length === 0) {
		return [];
	}

	return subtract(operands[ 0 ], operands.slice(1), options);
}

/**
 * Paint-ordered **Minus Back**: the top operand (last) minus all the ones below
 * it.
 */
export function minusBack(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): CurvePath {
	if (operands.length === 0) {
		return [];
	}

	return subtract(
		operands[ operands.length - 1 ],
		operands.slice(0, -1),
		options
	);
}

/**
 * Resolve self-intersections and overlapping contours of one shape into
 * clean, non-overlapping contours that fill the same region under
 * `fillRule` (default `"nonzero"`). The result fills identically under both
 * fill rules.
 */
export function removeOverlaps(
	path: PathInput,
	options: PathfinderOptions = {}
): CurvePath {
	return run([ path ], options, m => m !== NONE);
}

/** Alias of {@link removeOverlaps}. */
export const simplifyRegion = removeOverlaps;
