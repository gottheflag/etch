/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcCurves } from "../geometry/arc/curves.js";
import { lineCurve } from "../geometry/convert/make.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { curveLength } from "../geometry/curve/length.js";
import { tangentAt } from "../geometry/curve/evaluate.js";
import type {
	PathInput,
	CurvePath,
	CurveContour,
	Curve
} from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { ExtendOptions } from "./options.js";
import { reverseContour } from "./reverse.js";

import { addScaled } from "../math/vector.js";

/**
 * Extend the ends of open contours by `distance` along their direction (Extend
 * Path).
 */
export function extendPath(
	input: PathInput,
	distance: number,
	options: ExtendOptions = {}
): CurvePath {
	const at = options.at ?? "end";
	const mode = options.mode ?? "line";

	if (!(distance > 0)) {
		return toCurvePath(input);
	}

	const extendEnd = (c: CurveContour): CurveContour => {
		const curves = c.curves.slice();
		const last = curves[ curves.length - 1 ];

		if (mode === "line" || last.line) {
			const t = tangentAt(last, 1);

			if (last.line) {
				curves[ curves.length - 1 ] = lineCurve(
					last.p0,
					addScaled(last.p3, t, distance)
				);
			} else {
				curves.push(lineCurve(last.p3,
					addScaled(last.p3, t, distance)));
			}
		} else if (last.arc) {
			const r = Math.max(last.arc.rx, last.arc.ry);
			const extra = (distance / r) * Math.sign(last.arc.sweep);

			const more = arcCurves({
				...last.arc,
				start: last.arc.start + last.arc.sweep,
				sweep: extra
			});

			more[ 0 ] = {
				...more[ 0 ],
				p0: last.p3
			};
			curves.push(...more);
		} else {
			// Extrapolate the cubic: the same polynomial on [0, 1 + δ], δ found
			// by length.
			let lo = 0;
			let hi = 4;
			const total = curveLength(last);

			for (let i = 0; i < 60; i++) {
				const mid = (lo + hi) / 2;
				const ext = extrapolate(last, 1 + mid);

				if (curveLength(ext) - total < distance) {
					lo = mid;
				} else {
					hi = mid;
				}
			}

			const ext = extrapolate(last, 1 + (lo + hi) / 2);

			curves[ curves.length - 1 ] = {
				...ext,
				p0: last.p0
			};
		}

		return {
			start: c.start,
			curves,
			closed: false
		};
	};

	return toCurvePath(input).map(c => {
		if (c.closed || c.curves.length === 0) {
			return c;
		}

		let out = c;

		if (at === "end" || at === "both") {
			out = extendEnd(out);
		}

		if (at === "start" || at === "both") {
			out = reverseContour(extendEnd(reverseContour(out)));
		}

		return out;
	});
}

/** The cubic `c` re-parameterized over `[0, u]` (u > 1 extrapolates). */
function extrapolate(c: Curve, u: number): Curve {
	// Blossoming: control points of the segment [0, u] are B(0,0,0), B(0,0,u),
	// B(0,u,u), B(u,u,u).
	const pts = [ c.p0, c.p1, c.p2, c.p3 ];

	const blossom = (a: number, b: number, d: number): Vector => {
		let q = pts.slice();

		for (const t of [ a, b, d ]) {
			q = q.slice(1).map((p, i) => ({
				x: q[ i ].x * (1 - t) + p.x * t,
				y: q[ i ].y * (1 - t) + p.y * t
			}));
		}

		return q[ 0 ];
	};

	return {
		p0: blossom(0, 0, 0),
		p1: blossom(0, 0, u),
		p2: blossom(0, u, u),
		p3: blossom(u, u, u)
	};
}
