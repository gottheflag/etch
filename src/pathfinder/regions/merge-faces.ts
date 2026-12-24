/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reverseCurve } from "../../geometry/curve/split.js";
import type { CurvePath } from "../../geometry/types.js";
import { loopContour } from "../link/contour.js";
import { linkLoops } from "../link/loops.js";
import type { RegionGraph, Directed } from "../types.js";

/**
 * The outline of a set of faces merged into one shape (the Shape Builder
 * drag): the edges between selected and unselected faces, linked into
 * contours. No boolean operation is re-run, so the result shares its edges
 * exactly with the faces around it.
 */
export function mergeFaces(
	graph: RegionGraph,
	faceIds: readonly number[]
): CurvePath {
	const selected = new Set(faceIds);
	const arr = graph.arrangement;
	const list: Directed[] = [];

	for (const e of graph.edges) {
		const l = selected.has(e.left);
		const r = selected.has(e.right);

		if (l === r) {
			continue;
		}

		const p = arr.pieces[ e.id ];

		if (l) {
			list.push({
				curve: p.curve,
				from: p.from,
				to: p.to,
				origin: p.origin,
				reversed: false
			});
		} else {
			list.push({
				curve: reverseCurve(p.curve),
				from: p.to,
				to: p.from,
				origin: p.origin,
				reversed: true
			});
		}
	}

	return linkLoops(list, arr).map(l => loopContour(l, arr).contour);
}
