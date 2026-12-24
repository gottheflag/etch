/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { curveLength } from "../geometry/curve/length.js";
import { subCurve } from "../geometry/curve/split.js";
import { tangentAt, pointAt } from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { PathInput, CurvePath, Curve } from "../geometry/types.js";
import type { Vector } from "../types.js";

/**
 * Round the corners of a shape (Round Corners). `radius` may be a number or
 * a function of `(contour, anchor)` returning the radius for that corner
 * (`0` keeps it sharp). Corners between straight segments get an exact
 * circular fillet; corners touching curves are filleted along the curve
 * tangents. Smooth anchors are left alone.
 */
export function roundCorners(
	input: PathInput,
	radius: number | ((contour: number, anchor: number) => number)
): CurvePath {
	return toCurvePath(input).map((c, ci) => {
		const curves = c.closed ? fillCurves(c) : [ ...c.curves ];
		const n = curves.length;

		if (n === 0) {
			return c;
		}

		interface Cut {
			start: Vector;
			end: Vector;
			h1: Vector;
			h2: Vector;
		}

		const cuts: Array<Cut | null> = new Array(n).fill(null);
		const trimStart = new Array(n).fill(0);
		const trimEnd = new Array(n).fill(1);

		for (let i = 0; i < n; i++) {
			if (!c.closed && i === 0) {
				continue;
			}

			const r = typeof radius === "function" ? radius(ci, i) : radius;

			if (!(r > 0)) {
				continue;
			}

			const before = curves[ (i - 1 + n) % n ];
			const after = curves[ i ];
			const a = tangentAt(before, 1);
			const b = tangentAt(after, 0);
			const cosT = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y));
			const theta = Math.acos(cosT); // turning angle

			if (theta < 1e-3 || Math.PI - theta < 1e-3) {
				continue;
			}

			// Tangent length from the corner to where the fillet touches.
			let tl = r * Math.tan(theta / 2);

			// Never eat more than half of either neighbouring segment.
			tl = Math.min(
				tl,
				curveLength(before) * 0.5,
				curveLength(after) * 0.5
			);

			const tb = 1 - tl / Math.max(curveLength(before), 1e-12);
			const ta = tl / Math.max(curveLength(after), 1e-12);

			trimEnd[ (i - 1 + n) % n ] = Math.min(
				trimEnd[ (i - 1 + n) % n ],
				tb
			);
			trimStart[ i ] = Math.max(trimStart[ i ], ta);

			const start = pointAt(before, tb);
			const end = pointAt(after, ta);
			const da = tangentAt(before, tb);
			const db = tangentAt(after, ta);
			const rr = tl / Math.tan(theta / 2);
			const h = (4 / 3) * Math.tan(theta / 4) * rr;

			cuts[ i ] = {
				start,
				end,
				h1: { x: start.x + da.x * h, y: start.y + da.y * h },
				h2: { x: end.x - db.x * h, y: end.y - db.y * h }
			};
		}

		const out: Curve[] = [];

		for (let i = 0; i < n; i++) {
			const cut = cuts[ i ];

			if (cut) {
				out.push({
					p0: cut.start,
					p1: cut.h1,
					p2: cut.h2,
					p3: cut.end
				});
			}

			const s = curves[ i ];
			const t0 = trimStart[ i ];
			const t1 = trimEnd[ i ];

			if (t1 - t0 > 1e-9) {
				out.push(t0 === 0 && t1 === 1 ? s : subCurve(s, t0, t1));
			}
		}

		// Close the loop: a fillet at anchor 0 belongs at the end for
		// open-start bookkeeping.
		if (c.closed && cuts[ 0 ]) {
			out.push(out.shift()!);
		}

		for (let i = 1; i < out.length; i++) {
			out[ i ].p0 = out[ i - 1 ].p3;
		}

		if (c.closed && out.length) {
			out[ out.length - 1 ].p3 = out[ 0 ].p0;
		}

		return {
			start: out[ 0 ]?.p0 ?? c.start,
			curves: out,
			closed: c.closed
		};
	});
}
