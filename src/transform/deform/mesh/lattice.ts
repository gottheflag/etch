/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Box } from "../../../geometry/types.js";
import type { Vector } from "../../../types.js";

/**
 * An evenly spaced `rows × columns` grid over a box: the starting point for
 * {@link meshWarp} and {@link freeFormDeform}.
 */
export function latticeGrid(
	box: Box,
	rows: number,
	columns: number
): Vector[][] {
	return Array.from(
		{ length: rows },
		(_, i) => Array.from(
			{ length: columns },
			(__, j) => ({
				x: box.x + (box.width * j) / (columns - 1),
				y: box.y + (box.height * i) / (rows - 1)
			})
		)
	);
}
