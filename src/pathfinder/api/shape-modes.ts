/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import {
	unite as uniteCurves,
	intersect as intersectCurves,
	subtract as subtractCurves,
	exclude as excludeCurves,
	minusFront as minusFrontCurves,
	minusBack as minusBackCurves,
	removeOverlaps as removeOverlapsCurves
} from "../operations/shape-modes.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput } from "../types.js";

/** Area covered by any operand (**Unite**). */
export function unite(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Path {
	return Path.fromCurves(uniteCurves(operands, options));
}

/** Area covered by every operand (**Intersect**). */
export function intersect(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Path {
	return Path.fromCurves(intersectCurves(operands, options));
}

/** `subject` minus every clip. */
export function subtract(
	subject: OperandInput,
	clips: OperandInput | readonly OperandInput[],
	options: PathfinderOptions = {}
): Path {
	return Path.fromCurves(subtractCurves(subject, clips, options));
}

/** Area covered by an odd number of operands (**Exclude**, XOR). */
export function exclude(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Path {
	return Path.fromCurves(excludeCurves(operands, options));
}

/** The bottom operand minus everything above it (**Minus Front**). */
export function minusFront(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Path {
	return Path.fromCurves(minusFrontCurves(operands, options));
}

/** The top operand minus everything below it (**Minus Back**). */
export function minusBack(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Path {
	return Path.fromCurves(minusBackCurves(operands, options));
}

/** One path's filled region with self-overlaps resolved into clean contours. */
export function removeOverlaps(
	path: PathInput,
	options: PathfinderOptions = {}
): Path {
	return Path.fromCurves(removeOverlapsCurves(path, options));
}
