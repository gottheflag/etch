/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { arcCurves } from "../arc/curves.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { pointAt } from "../curve/evaluate.js";
import { isFlat } from "../curve/flatness.js";
import { curveLength } from "../curve/length.js";
import type { Curve, PathInput, CurvePath } from "../types.js";
import {
	offEllipse,
	standardCircle,
	ellipseThrough,
	arcBetween
} from "./ellipse.js";
import type { Ellipse, Constraint } from "./types.js";
import type { RecognizeArcsOptions } from "./options.js";
import { dist } from "../../math/vector.js";

function sampleCurves(curves: Curve[], n = 16): Vector[] {
	const out: Vector[] = [ curves[ 0 ].p0 ];

	for (const c of curves) {
		for (let i = 1; i <= n; i++) {
			out.push(pointAt(c, i / n));
		}
	}

	return out;
}

/**
 * The ellipse (or circle) that a run of curves follows within `tol`, or `null`.
 */
function fitRun(
	curves: Curve[],
	tol: number,
	ellipses: boolean
): Ellipse | null {
	const pts = sampleCurves(curves);
	const span = Math.max(...pts.map(p => dist(p, curves[ 0 ].p0)));

	const sane = (e: Ellipse) => e.rx < span * 1e3
		&& e.ry < span * 1e3
		&& Math.max(e.rx, e.ry) / Math.min(e.rx, e.ry) < 100;

	const fits = (e: Ellipse | null): e is Ellipse => e !== null
		&& sane(e)
		&& offEllipse(e, pts) <= tol;

	// Standard circle approximations are recovered exactly.
	const exact = curves.map(c => standardCircle(c, tol));

	if (exact.every(e => e !== null)) {
		const e0 = exact[ 0 ]!;

		if (exact.every(e => dist(e!.center, e0.center) <= tol && Math.abs(e!.rx - e0.rx) <= tol)
			&& fits(e0)) {
			return e0;
		}
	}

	// Otherwise: weighted fit, end points and end tangents (exact on an arc
	// approximation) heavily, samples lightly.
	const constraints: Constraint[] = [];

	for (const c of curves) {
		constraints.push({
			p: c.p0,
			tangent: { x: c.p1.x - c.p0.x, y: c.p1.y - c.p0.y },
			weight: 1e4
		});

		for (let i = 1; i < 8; i++) {
			constraints.push({ p: pointAt(c, i / 8), weight: 1e-3 });
		}
	}

	const last = curves[ curves.length - 1 ];

	constraints.push({
		p: last.p3,
		tangent: { x: last.p3.x - last.p2.x, y: last.p3.y - last.p2.y },
		weight: 1e4
	});

	const e = ellipseThrough(constraints);

	if (!e) {
		return null;
	}

	// Nearly round: make it an exact circle if that still fits.
	if (Math.abs(e.rx - e.ry) <= tol) {
		const r = (e.rx + e.ry) / 2;

		const circle = {
			center: e.center,
			rx: r,
			ry: r,
			rotation: 0
		};

		if (fits(circle)) {
			return circle;
		}
	}

	return ellipses && fits(e) ? e : null;
}

/**
 * Replace cubic curves that follow a circle or an ellipse within
 * `tolerance` by exact arcs (`Curve.arc`), so they are written as `A`
 * commands and measured exactly. Consecutive curves on the same ellipse
 * are recognized together and share it. Lines and existing arcs are kept;
 * end points never move.
 */
export function recognizeArcs(
	input: PathInput,
	options: RecognizeArcsOptions = {}
): CurvePath {
	const tol = options.tolerance ?? 1e-3;
	const ellipses = options.ellipses ?? true;

	return toCurvePath(input).map(c => {
		const out: Curve[] = [];
		const curves = c.curves;
		let i = 0;

		while (i < curves.length) {
			const s = curves[ i ];

			// Candidates: real cubics, long enough to tell a curve from a line.
			if (s.line
				|| s.arc
				|| isFlat(s, tol)
				|| curveLength(s) <= tol * 8) {
				out.push(s);
				i++;
				continue;
			}

			let best: Ellipse | null = fitRun([ s ], tol, ellipses);
			let end = i + 1;

			if (!best) {
				out.push(s);
				i++;
				continue;
			}

			// Grow the run while one ellipse still fits it (and it stays under
			// a full turn).
			while (end < curves.length) {
				const next = curves[ end ];

				if (next.line || next.arc || isFlat(next, tol)) {
					break;
				}

				const e = fitRun(curves.slice(i, end + 1), tol, ellipses);

				if (!e) {
					break;
				}

				best = e;
				end++;
			}

			// One arc per original curve, all on the shared ellipse, split into
			// ≤ 90° pieces.
			for (let k = i; k < end; k++) {
				const cur = curves[ k ];
				const arc = arcBetween(best, cur.p0, pointAt(cur, 0.5), cur.p3);
				const pieces = arcCurves(arc);

				pieces[ 0 ].p0 = cur.p0;
				pieces[ pieces.length - 1 ].p3 = cur.p3;

				for (let j = 1; j < pieces.length; j++) {
					pieces[ j ].p0 = pieces[ j - 1 ].p3;
				}

				out.push(...pieces);
			}

			i = end;
		}

		return {
			start: c.start,
			curves: out,
			closed: c.closed
		};
	});
}
