/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reverseCurve } from "../../geometry/curve/split.js";
import { bounds } from "../../geometry/measure/bounds.js";
import type { Box, CurvePath } from "../../geometry/types.js";
import { arrange } from "../arrangement/arrange.js";
import { link } from "../link/loops.js";
import type { PathfinderOptions } from "../options.js";
import type { Directed, Operand } from "../types.js";

const overlaps = (a: Box, b: Box) => a.x <= b.x + b.width
	&& b.x <= a.x + a.width
	&& a.y <= b.y + b.height
	&& b.y <= a.y + a.height;

/**
 * Each cell intersected with a region (`mode: "inside"`, default) or minus
 * it (`"outside"`), `null` where nothing is left. All results come from one
 * arrangement of the region and every cell, so the cost grows with the
 * outline's size plus the number of cells, not their product. Cells may
 * touch or overlap; each result only depends on its own cell. The region
 * must be clean (no overlaps, nonzero fill), as Pathfinder results are.
 */
export function clipCells(
	region: CurvePath,
	cells: ReadonlyArray<CurvePath | Operand>,
	options: PathfinderOptions & { mode?: "inside" | "outside" } = {}
): Array<CurvePath | null> {
	const inside = (options.mode ?? "inside") === "inside";
	const regionBox = bounds(region);
	const out: Array<CurvePath | null> = cells.map(() => null);
	const used: number[] = [];

	cells.forEach((cell, i) => {
		const path = "path" in cell ? cell.path as CurvePath : cell;
		const box = bounds(path);

		if (box && (!inside || (regionBox && overlaps(box, regionBox)))) {
			used.push(i);
		}
	});

	if (used.length === 0) {
		return out;
	}

	const arr = arrange(
		[ region, ...used.map(i => cells[ i ]) ],
		{ tolerance: options.tolerance }
	);

	// Each piece of outline bounds the result of every cell that covers
	// one side of it and not the other (on the kept side of the region).
	const directed: Directed[][] = used.map(() => []);

	for (const p of arr.pieces) {
		const keepLeft = ((p.left & 1n) !== 0n) === inside;
		const keepRight = ((p.right & 1n) !== 0n) === inside;

		if (!keepLeft && !keepRight) {
			continue;
		}

		const bits = ((p.left | p.right) >> 1n).toString(2);

		for (let k = bits.length - 1, j = 0; k >= 0; k--, j++) {
			if (bits[ k ] !== "1") {
				continue;
			}

			const bit = 1n << BigInt(j + 1);
			const l = keepLeft && (p.left & bit) !== 0n;
			const r = keepRight && (p.right & bit) !== 0n;

			if (l === r) {
				continue;
			}

			directed[ j ].push(l
				? {
					curve: p.curve,
					from: p.from,
					to: p.to,
					origin: p.origin,
					reversed: false
				}
				: {
					curve: reverseCurve(p.curve),
					from: p.to,
					to: p.from,
					origin: p.origin,
					reversed: true
				});
		}
	}

	used.forEach((cellIndex, j) => {
		if (directed[ j ].length === 0) {
			return;
		}

		const path = link(directed[ j ], arr);

		if (path.length > 0) {
			out[ cellIndex ] = path;
		}
	});

	options.report?.({ ...arr.report });

	return out;
}
