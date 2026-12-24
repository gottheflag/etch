/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { bounds as boundsOf } from "../../geometry/measure/bounds.js";
import { lineCurve } from "../../geometry/convert/make.js";
import type { CurvePath } from "../../geometry/types.js";
import { NONE } from "../coverage.js";
import type { SplitGridOptions } from "../options.js";
import type { OperandInput, GridCell } from "../types.js";
import { run } from "./run.js";
import { clipCells } from "./clip-cells.js";

/**
 * **Split Grid**: cut the filled region of a shape into a grid of cells.
 *
 * Each cell is the exact intersection of the shape with the cell's
 * rectangle, so curves stay curves and holes are kept. With no gap,
 * neighbouring cells share their edges exactly (no material is lost). Cells
 * the shape does not reach are left out.
 *
 * @throws RangeError when `rows`/`columns` are not positive integers or the
 * gaps leave no room for the cells.
 */
export function splitGrid(
	shape: OperandInput,
	options: SplitGridOptions
): GridCell[] {
	const { rows, columns, gap = 0, bounds, ...rest } = options;

	if (!Number.isInteger(rows) || rows < 1) {
		throw new RangeError(`splitGrid: rows must be a positive integer (got ${rows})`);
	}

	if (!Number.isInteger(columns) || columns < 1) {
		throw new RangeError(`splitGrid: columns must be a positive integer (got ${columns})`);
	}

	const gx = typeof gap === "number" ? gap : gap.x ?? 0;
	const gy = typeof gap === "number" ? gap : gap.y ?? 0;

	if (!(gx >= 0) || !(gy >= 0)) {
		throw new RangeError("splitGrid: gap must be zero or positive");
	}

	const region = run([ shape ], rest, m => m !== NONE);
	const box = bounds ?? boundsOf(region);

	if (!box || region.length === 0) {
		return [];
	}

	const w = (box.width - gx * (columns - 1)) / columns;
	const h = (box.height - gy * (rows - 1)) / rows;

	if (!(w > 0) || !(h > 0)) {
		throw new RangeError("splitGrid: the gaps leave no room for the cells");
	}

	// Written so that, without gaps, a cell's right/bottom edge is
	// bit-identical to the next cell's left/top edge.
	const x0 = (c: number) => box.x + c * w + c * gx;

	const x1 = (c: number) => c === columns - 1
		? box.x + box.width
		: box.x + (c + 1) * w + c * gx;

	const y0 = (r: number) => box.y + r * h + r * gy;

	const y1 = (r: number) => r === rows - 1
		? box.y + box.height
		: box.y + (r + 1) * h + r * gy;

	const places: Array<{ row: number; column: number }> = [];
	const rects: CurvePath[] = [];

	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			const left = x0(column);
			const right = x1(column);
			const top = y0(row);
			const bottom = y1(row);

			const a = {
				x: left,
				y: top
			};

			const b = {
				x: right,
				y: top
			};

			const c = {
				x: right,
				y: bottom
			};

			const d = {
				x: left,
				y: bottom
			};

			places.push({ row, column });

			rects.push([
				{
					start: a,
					closed: true,
					curves: [
						lineCurve(a, b),
						lineCurve(b, c),
						lineCurve(c, d),
						lineCurve(d, a)
					]
				}
			]);
		}
	}

	// All cells from one arrangement (reported through the region's report
	// only).
	const cells: GridCell[] = [];

	clipCells(
		region,
		rects,
		{ tolerance: rest.tolerance }
	).forEach((path, k) => {
		if (path) {
			cells.push({
				...places[ k ],
				path
			});
		}
	});

	return cells;
}
