/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reverseCurve } from "../../geometry/curve/split.js";
import { contourArea } from "../../geometry/measure/area.js";
import { contourContains } from "../../geometry/measure/winding.js";
import { arrange } from "../arrangement/arrange.js";
import { NONE, members, top } from "../coverage.js";
import { loopContour } from "../link/contour.js";
import { linkLoops } from "../link/loops.js";
import type { PathfinderOptions } from "../options.js";
import type {
	OperandInput,
	RegionGraph,
	Directed,
	RegionFace,
	RegionEdge
} from "../types.js";

/**
 * Build the region graph of the operands: every face bounded by any of
 * their outlines (including where a single shape overlaps itself), every
 * edge with the faces on both sides, and every vertex. Faces outside all
 * operands are not listed (`-1` in edges). Neighbouring faces share their
 * edges exactly.
 */
export function regionGraph(
	operands: readonly OperandInput[],
	options: PathfinderOptions = {}
): RegionGraph {
	const arr = arrange(operands, options);
	// Two half-edges per piece, one for each covered side, the side on its
	// left.
	const half: Directed[] = [];
	const mask: bigint[] = [];
	const halfOf: Array<[ number, number ]> = arr.pieces.map(() => [ -1, -1 ]);

	arr.pieces.forEach((p, i) => {
		if (p.left !== NONE) {
			halfOf[ i ][ 0 ] = half.length;
			half.push({
				curve: p.curve,
				from: p.from,
				to: p.to,
				origin: p.origin,
				reversed: false,
				piece: i
			});
			mask.push(p.left);
		}

		if (p.right !== NONE) {
			halfOf[ i ][ 1 ] = half.length;
			half.push({
				curve: reverseCurve(p.curve),
				from: p.to,
				to: p.from,
				origin: p.origin,
				reversed: true,
				piece: i
			});
			mask.push(p.right);
		}

		const [ f, b ] = halfOf[ i ];

		if (f >= 0 && b >= 0) {
			half[ f ].twin = b;
			half[ b ].twin = f;
		}
	});

	const index = new Map<Directed, number>(half.map((h, i) => [ h, i ]));

	// Trace every face boundary (sharpest left turn keeps each face on the
	// left).
	const loops = linkLoops(half, arr).map(loop => {
		const { contour } = loopContour(loop, arr);

		return {
			loop,
			contour,
			area: contourArea(contour),
			mask: mask[ index.get(loop[ 0 ])! ]
		};
	});

	// Outer boundaries are counter-clockwise (positive area); holes go to the
	// smallest outer boundary of the same coverage that contains them.
	const outers = loops.filter(l => l.area > 0).sort((a, b) => a.area - b.area);
	const faces: RegionFace[] = [];
	const faceOfHalf = new Int32Array(half.length).fill(-1);
	const faceOfOuter = new Map<(typeof loops)[ number ], number>();

	for (const o of outers) {
		const id = faces.length;

		faceOfOuter.set(o, id);

		const ops = members(o.mask);

		faces.push({
			id,
			path: [ o.contour ],
			operands: ops,
			top: top(o.mask),
			area: o.area,
			edges: [],
			neighbors: []
		});

		for (const h of o.loop) {
			faceOfHalf[ index.get(h)! ] = id;
		}
	}

	for (const h of loops.filter(l => l.area <= 0)) {
		const owner = outers.find(o => o.mask === h.mask
			&& contourContains(o.contour, h.contour));

		let id: number;

		if (owner) {
			id = faceOfOuter.get(owner)!;
			faces[ id ].path.push(h.contour);
			faces[ id ].area += h.area;
		} else {
			// A hole with no boundary around it cannot happen for covered
			// regions; keep it visible.
			id = faces.length;
			faces.push({
				id,
				path: [ h.contour ],
				operands: members(h.mask),
				top: top(h.mask),
				area: Math.abs(h.area),
				edges: [],
				neighbors: []
			});
			arr.report.exact = false;
		}

		for (const d of h.loop) {
			faceOfHalf[ index.get(d)! ] = id;
		}
	}

	const edges: RegionEdge[] = arr.pieces.map((p, i) => {
		const [ f, b ] = halfOf[ i ];
		const info = arr.provenance[ p.origin.source ];

		return {
			id: i,
			curve: p.curve,
			from: p.from,
			to: p.to,
			left: f >= 0
				? faceOfHalf[ f ]
				: -1,
			right: b >= 0 ? faceOfHalf[ b ] : -1,
			source: {
				...info,
				t0: p.origin.t0,
				t1: p.origin.t1,
				reversed: false
			}
		};
	});

	for (const e of edges) {
		for (const [ a, b ] of [ [ e.left, e.right ], [ e.right, e.left ] ]) {
			if (a < 0) {
				continue;
			}

			faces[ a ].edges.push(e.id);

			if (b >= 0 && b !== a && !faces[ a ].neighbors.includes(b)) {
				faces[ a ].neighbors.push(b);
			}
		}
	}

	for (const f of faces) {
		f.edges = [ ...new Set(f.edges) ];
	}

	if (options.report) {
		options.report({ ...arr.report });
	}

	return {
		vertices: arr.nodes,
		edges,
		faces,
		report: { ...arr.report },
		arrangement: arr
	};
}
