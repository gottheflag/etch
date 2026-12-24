/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import { shapeCorners } from "../corners.js";
import { offsetPath } from "../offset.js";
import type { OffsetOptions, CornerOptions } from "../options.js";
import { roundCorners as roundCornersCurves } from "../round-corners.js";

/**
 * Grows (`distance > 0`) or shrinks a filled shape by a fixed distance (Offset
 * Path).
 */
export function offset(
	path: PathInput,
	distance: number,
	options: OffsetOptions = {}
): Path {
	return Path.fromCurves(offsetPath(path, distance, options));
}

/**
 * Rounds corners by `radius`, or by a radius per `(contour, anchor)` (Round
 * Corners).
 */
export function roundCorners(
	path: PathInput,
	radius: number | ((contour: number, anchor: number) => number)
): Path {
	return Path.fromCurves(roundCornersCurves(path, radius));
}

/** Fillet, chamfer or invert corners, with symmetric or asymmetric sizes. */
export function corners(path: PathInput, options: CornerOptions): Path {
	return Path.fromCurves(shapeCorners(path, options));
}
