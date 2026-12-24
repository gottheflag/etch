/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../geometry/types.js";
import { removeOverlaps } from "../pathfinder/operations/shape-modes.js";
import type { Matrix } from "../transform/matrix/types.js";
import { invertMatrix as invert } from "../transform/matrix/compose.js";
import { transformPath } from "../transform/matrix/apply.js";
import type { StrokeOptions } from "./options.js";
import { outlineStroke } from "./stroke.js";

/**
 * The outline of a stroke that does not scale with the drawing
 * (`vector-effect: non-scaling-stroke`): the path is drawn with `transform`,
 * the stroke width applies on screen. The result is in the path's own
 * coordinates (apply `transform` to see it on screen). Overlaps are merged.
 */
export function nonScalingStroke(
	input: PathInput,
	transform: Matrix,
	options: StrokeOptions = {}
): CurvePath {
	const inverse = invert(transform);

	if (!inverse) {
		return [];
	}

	const screen = transformPath(input, transform);

	return transformPath(
		removeOverlaps(toCurvePath(outlineStroke(
			screen,
			{ ...options, precision: 15 }
		).segments)),
		inverse
	);
}
