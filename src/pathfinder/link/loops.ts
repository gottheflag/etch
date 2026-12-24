/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { tangentAt, curvatureAt } from "../../geometry/curve/evaluate.js";
import { contourArea } from "../../geometry/measure/area.js";
import type { Curve, CurvePath } from "../../geometry/types.js";
import { crossSign } from "../../math/predicates.js";
import type { Vector } from "../../types.js";
import { toContour, merge } from "./contour.js";
import type { Directed, Arrangement } from "../types.js";

const direction = (c: Curve): Vector => ({
	x: c.p3.x - c.p0.x,
	y: c.p3.y - c.p0.y
});

function turn(inDir: Vector, outDir: Vector): number {
	return Math.atan2(
		inDir.x * outDir.y - inDir.y * outDir.x,
		inDir.x * outDir.x + inDir.y * outDir.y
	);
}

/**
 * Link directed pieces into closed contours. At a vertex with several
 * continuations the sharpest left turn is taken, so regions that only touch
 * at a point become separate contours and every contour hugs its region.
 */
export function link(pieces: Directed[], arr: Arrangement): CurvePath {
	return linkLoops(pieces, arr).map(l => toContour(merge(l, arr), arr));
}

/**
 * Like {@link link}, but returns the loops of directed pieces (before merging).
 */
export function linkLoops(pieces: Directed[], arr: Arrangement): Directed[][] {
	const outgoing = new Map<number, number[]>();

	pieces.forEach((p, i) => {
		const list = outgoing.get(p.from);

		if (list) {
			list.push(i);
		} else {
			outgoing.set(p.from, [ i ]);
		}
	});

	const used = new Uint8Array(pieces.length);
	const loops: Directed[][] = [];

	for (let s = 0; s < pieces.length; s++) {
		if (used[ s ]) {
			continue;
		}

		const loop: Directed[] = [];
		let cur = s;
		const start = pieces[ s ].from;

		for (let guard = 0; guard <= pieces.length; guard++) {
			used[ cur ] = 1;
			loop.push(pieces[ cur ]);

			const at = pieces[ cur ].to;

			if (at === start) {
				break;
			}

			const twin = pieces[ cur ].twin;

			const options = (outgoing.get(at) ?? []).filter(i => !used[ i ]
				&& i !== twin);

			if (options.length === 0) {
				break;
			}

			if (options.length === 1) {
				cur = options[ 0 ];
				continue;
			}

			const inDir = tangentAt(pieces[ cur ].curve, 1);
			let best = options[ 0 ];
			let bestTurn = -Infinity;
			let bestCurv = -Infinity;

			for (const i of options) {
				const t = turn(inDir, tangentAt(pieces[ i ].curve, 0));
				const k = curvatureAt(pieces[ i ].curve, 0);
				const tie = Math.abs(t - bestTurn) <= 1e-9;

				// Near-equal straight directions: decide exactly which one is
				// further left.
				const exactLeft = tie && pieces[ i ].curve.line && pieces[ best ].curve.line
					? crossSign(direction(pieces[ best ].curve), direction(pieces[ i ].curve)) > 0
					: tie && k > bestCurv;

				if (t > bestTurn + 1e-9 || exactLeft) {
					best = i;
					bestTurn = t;
					bestCurv = k;
				}
			}

			cur = best;
		}

		if (loop[ loop.length - 1 ].to !== start) {
			// Open chain: could not be closed. Reported, so it never goes
			// unnoticed.
			arr.report.unlinked += loop.length;
			arr.report.exact = false;
			continue;
		}

		// A loop enclosing (almost) nothing — thinner than the tolerance all
		// along — is
		// numerical debris from nearly coincident outlines: dropped and
		// counted.
		let perimeter = 0;

		for (const d of loop) {
			perimeter += Math.hypot(
				d.curve.p3.x - d.curve.p0.x,
				d.curve.p3.y - d.curve.p0.y
			);
		}

		const a = contourArea({
			start: loop[ 0 ].curve.p0,
			curves: loop.map(d => d.curve),
			closed: true
		});

		if (Math.abs(a) <= arr.tolerance * perimeter) {
			arr.report.slivers++;
			continue;
		}

		loops.push(loop);
	}

	return loops;
}
