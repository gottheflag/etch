/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";
import type {
	ContourRole,
	ContourNesting,
	FillRule,
	PathInput
} from "./types.js";
import { toCurvePath } from "./convert/to-curve-path.js";
import { normalAt, pointAt } from "./curve/evaluate.js";
import {
	WindingIndex,
	contourContains
} from "./measure/winding.js";
import { contourArea } from "./measure/area.js";
import { fillCurves } from "./measure/fill-curves.js";

/**
 * How the contours of a path nest and what each one is for the fill:
 * outer boundary, hole, or neither (Boundary Extraction without boolean
 * operations). Meant for paths whose contours do not cross each other;
 * resolve crossings first with `Pathfinder.removeOverlaps` (or use
 * `Pathfinder.boundaries`).
 */
export function nesting(
	input: PathInput,
	fillRule: FillRule = "nonzero"
): ContourNesting[] {
	const path = toCurvePath(input).filter(c => c.curves.length > 0).map(c => ({
		...c,
		curves: fillCurves(c),
		closed: true
	}));

	const index = new WindingIndex(path);

	const filled = (p: Vector) => {
		const w = index.winding(p);

		return fillRule === "evenodd" ? (w & 1) === 1 : w !== 0;
	};

	const areas = path.map(c => contourArea(c));

	const scale = Math.max(
		1,
		...path.flatMap(c => c.curves.map(s => Math.max(
			Math.abs(s.p0.x),
			Math.abs(s.p0.y)
		)))
	);

	return path.map((c, i) => {
		// Parent: the smallest other contour containing this one.
		let parent = -1;
		let depth = 0;

		path.forEach((o, j) => {
			if (j === i
				|| Math.abs(areas[ j ]) <= Math.abs(areas[ i ])
				|| !contourContains(o, c)) {
				return;
			}

			depth++;

			if (parent < 0
				|| Math.abs(areas[ j ]) < Math.abs(areas[ parent ])) {
				parent = j;
			}
		});

		// Probe the fill just left and right of the contour, on its longest
		// curve's middle.
		const s = c.curves.reduce((a, b) => (Math.hypot(b.p3.x - b.p0.x, b.p3.y - b.p0.y) > Math.hypot(a.p3.x - a.p0.x, a.p3.y - a.p0.y)
			? b
			: a));

		const p = pointAt(s, 0.5);
		const n = normalAt(s, 0.5);
		const d = scale * 1e-7;
		const left = filled({ x: p.x + n.x * d, y: p.y + n.y * d });
		const right = filled({ x: p.x - n.x * d, y: p.y - n.y * d });

		const orientation: 1 | -1 | 0 = areas[ i ] > 0
			? 1
			: areas[ i ] < 0 ? -1 : 0;

		// For a counter-clockwise contour the inside is on its left.
		const inside = orientation >= 0 ? left : right;
		const outside = orientation >= 0 ? right : left;

		const role: ContourRole = inside === outside
			? "none"
			: inside ? "outer" : "hole";

		return {
			contour: i,
			parent,
			depth,
			role,
			orientation,
			area: Math.abs(areas[ i ])
		};
	});
}
