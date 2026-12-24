/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { transformPath } from "../../transform/matrix/apply.js";
import { translation } from "../../transform/matrix/create.js";
import { framed } from "./center.js";
import type { RepeatGridOptions } from "./options.js";
import type { GridCopy } from "./types.js";

/**
 * **Grid Repeat**: copies of a shape in rows and columns, spaced by the
 * shape's size plus `gap`, with optional brick-like `shift` of every other
 * row or column. The first copy stays where the shape is.
 *
 * @throws RangeError when `rows`/`columns` are not positive integers.
 */
export function repeatGrid(
	input: PathInput,
	options: RepeatGridOptions
): GridCopy[] {
	const { rows, columns, gap = 0, shift = {} } = options;

	if (!Number.isInteger(rows) || rows < 1) {
		throw new RangeError(`repeatGrid: rows must be a positive integer (got ${rows})`);
	}

	if (!Number.isInteger(columns) || columns < 1) {
		throw new RangeError(`repeatGrid: columns must be a positive integer (got ${columns})`);
	}

	const shape = framed(input);

	if (!shape) {
		return [];
	}

	const gx = typeof gap === "number" ? gap : gap.x ?? 0;
	const gy = typeof gap === "number" ? gap : gap.y ?? 0;
	const copies: GridCopy[] = [];

	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			const dx = column * (shape.box.width + gx) + (row % 2 === 1
				? shift.x ?? 0
				: 0);
			const dy = row * (shape.box.height + gy) + (column % 2 === 1
				? shift.y ?? 0
				: 0);

			const matrix = translation(dx, dy);

			copies.push({
				index: copies.length,
				row,
				column,
				matrix,
				path: transformPath(shape.path, matrix)
			});
		}
	}

	return copies;
}
