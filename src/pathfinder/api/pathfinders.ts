/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Path } from "../../path/path.js";
import { crop as cropCurves } from "../operations/crop.js";
import { divide as divideCurves } from "../operations/divide.js";
import { merge as mergeCurves } from "../operations/merge.js";
import { outline as outlineCurves } from "../operations/outline.js";
import { trim as trimCurves } from "../operations/trim.js";
import type { PathfinderOptions, MergeOptions } from "../options.js";
import type { OperandInput } from "../types.js";
import type { Face, MergeGroup, OutlinePiece } from "./types.js";

/** Every distinct region of the operands' overlap (**Divide**). */
export function divide(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Face[] {
	return divideCurves(operands, options).map(face => ({
		...face,
		path: Path.fromCurves(face.path)
	}));
}

/** The visible part of every operand, in input order (**Trim**). */
export function trim(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Path[] {
	return trimCurves(operands, options).map(path => Path.fromCurves(path));
}

/**
 * Like {@link trim}, uniting visible parts that share a group key (**Merge**).
 */
export function merge(
	operands: readonly OperandInput[],
	options: MergeOptions = {}
): MergeGroup[] {
	return mergeCurves(operands, options).map(group => ({
		...group,
		path: Path.fromCurves(group.path)
	}));
}

/** Every operand below the top one, clipped to the top one (**Crop**). */
export function crop(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): Path[] {
	return cropCurves(operands, options).map(path => Path.fromCurves(path));
}

/** Every outline piece, split at all intersections (**Outline**). */
export function outline(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): OutlinePiece[] {
	return outlineCurves(operands, options).map(piece => ({
		...piece,
		path: Path.fromCurves(piece.path)
	}));
}
