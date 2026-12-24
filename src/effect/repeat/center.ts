/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { bounds } from "../../geometry/measure/bounds.js";
import type { Box, CurvePath, PathInput } from "../../geometry/types.js";
import type { Vector } from "../../types.js";

/** A path with its bounds and their centre (`null` when empty). */
export function framed(input: PathInput): {
	path: CurvePath;
	box: Box;
	center: Vector;
} | null {
	const path = toCurvePath(input);
	const box = bounds(path);

	if (!box) {
		return null;
	}

	return {
		path,
		box,
		center: {
			x: box.x + box.width / 2,
			y: box.y + box.height / 2
		}
	};
}
