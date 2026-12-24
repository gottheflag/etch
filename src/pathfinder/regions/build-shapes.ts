/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurveContour } from "../../geometry/types.js";
import type { RegionGraph, BuiltShape } from "../types.js";
import { mergeFaces } from "./merge-faces.js";

/**
 * Shape Builder: merge each group of faces into one shape, delete the
 * `remove`d faces, and keep every other face as a shape of its own.
 */
export function buildShapes(
	graph: RegionGraph,
	options: {
		merge?: readonly (readonly number[])[];
		remove?: readonly number[];
	} = {}
): BuiltShape[] {
	const removed = new Set(options.remove ?? []);
	const used = new Set<number>();
	const out: BuiltShape[] = [];

	for (const group of options.merge ?? []) {
		const ids = group.filter(id => !removed.has(id)
			&& !used.has(id)
			&& graph.faces[ id ]);

		if (ids.length === 0) {
			continue;
		}

		ids.forEach(id => used.add(id));
		out.push({
			path: mergeFaces(graph, ids),
			faces: ids,
			top: Math.max(...ids.map(id => graph.faces[ id ].top))
		});
	}

	for (const f of graph.faces) {
		if (used.has(f.id) || removed.has(f.id)) {
			continue;
		}

		out.push({
			path: f.path.map(copyContour),
			faces: [ f.id ],
			top: f.top
		});
	}

	return out;
}

function copyContour(c: CurveContour): CurveContour {
	return {
		start: { ...c.start },
		curves: c.curves.map(s => ({
			...s,
			p0: { ...s.p0 },
			p1: { ...s.p1 },
			p2: { ...s.p2 },
			p3: { ...s.p3 }
		})),
		closed: c.closed
	};
}
