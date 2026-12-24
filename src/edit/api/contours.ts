/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type { Vector } from "../../types.js";
import { type PathLocation } from "../../geometry/types.js";
import { closePath } from "../close.js";
import { cutAt } from "../cut-at.js";
import { extendPath } from "../extend.js";
import { joinSmooth as joinSmoothContours } from "../join.js";
import type { JoinOptions, ExtendOptions } from "../options.js";
import { reversePath } from "../reverse.js";
import { trimAt as trimAtCurves } from "../trim.js";

/**
 * Cuts contours at locations (Scissors / Knife on an outline). A closed contour
 * cut at `k` locations becomes `k` open contours; an open one becomes `k + 1`.
 */
export function cut(path: PathInput, locations: readonly PathLocation[]): Path {
	return Path.fromCurves(cutAt(path, locations));
}

/** Reverses the direction of every contour. */
export function reverse(path: PathInput): Path {
	return Path.fromCurves(reversePath(path));
}

/** Closes every open contour. */
export function close(path: PathInput): Path {
	return Path.fromCurves(closePath(path));
}

/**
 * Join the end of `a` to the start of `b` with a G0, G1 or G2 bridge (Advanced
 * Join).
 */
export function joinSmooth(
	a: PathInput,
	b: PathInput,
	options: JoinOptions = {}
): Path {
	const ca = toCurvePath(a);
	const cb = toCurvePath(b);

	if (!ca.length || !cb.length) {
		return Path.fromCurves([ ...ca, ...cb ]);
	}

	return Path.fromCurves([
		joinSmoothContours(ca[ ca.length - 1 ], cb[ 0 ], options)
	]);
}

/**
 * Extend open ends along their direction, straight or following the end curve
 * (Extend Path).
 */
export function extend(
	path: PathInput,
	distance: number,
	options: ExtendOptions = {}
): Path {
	return Path.fromCurves(extendPath(path, distance, options));
}

/**
 * Remove the piece between intersections nearest to `pick` (Trim to
 * Intersection).
 */
export function trimAt(
	path: PathInput,
	cutters: PathInput | null,
	pick: Vector
): Path {
	return Path.fromCurves(trimAtCurves(path, cutters, pick));
}
