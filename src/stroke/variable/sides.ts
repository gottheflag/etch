/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { fitCurve } from "../../edit/fit/curve.js";
import { curveLength } from "../../geometry/curve/length.js";
import {
	pointAt,
	tangentAt,
	curvatureAt
} from "../../geometry/curve/evaluate.js";
import { lineCurve } from "../../geometry/convert/make.js";
import { arcCurves } from "../../geometry/arc/curves.js";
import { reverseCurve, splitCurve } from "../../geometry/curve/split.js";
import type { Curve, CurveContour } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { left, close, dotT } from "./geometry.js";
import { addScaled } from "../../math/vector.js";

/**
 * One side of a curve offset by `dist(t)` (positive: left), fitted as cubics.
 */
function sideCurves(
	c: Curve,
	dist: (t: number) => number,
	tol: number,
	constant: boolean
): Curve[] {
	if (constant && dist(0) === 0) {
		return [ c ];
	}

	const len = curveLength(c);

	// Pieces turn little (see gentle), so a few dozen samples pin the offset
	// down well within tol.
	const n = Math.min(
		64,
		Math.max(16, Math.ceil(len / Math.max(tol * 16, len / 64)))
	);

	const pts: Vector[] = [];

	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const p = pointAt(c, t);

		pts.push(addScaled(p, left(tangentAt(c, t)), dist(t)));
	}

	// The side of a circular arc whose radius equals the offset collapses to
	// the centre.
	if (c.arc
		&& pts.every(q => Math.hypot(
			q.x - pts[ 0 ].x,
			q.y - pts[ 0 ].y
		) <= tol)) {
		return [];
	}

	if (c.line && constant) {
		return [ lineCurve(pts[ 0 ], pts[ n ]) ];
	}

	if (c.arc
		&& constant
		&& Math.abs(c.arc.rx - c.arc.ry) <= 1e-12 * c.arc.rx) {
		// Concentric arc: exact.
		const r = c.arc.rx + Math.sign(c.arc.sweep) * dist(0);

		if (r > 0) {
			const arcs = arcCurves({ ...c.arc, rx: r, ry: r });

			arcs[ 0 ] = {
				...arcs[ 0 ],
				p0: pts[ 0 ]
			};
			arcs[ arcs.length - 1 ] = {
				...arcs[ arcs.length - 1 ],
				p3: pts[ n ]
			};

			return arcs;
		}
	}

	return fitCurve(pts, { tolerance: tol / 2 }).curves;
}

/** Band of one curve between `-right(t)` and `left(t)`. */
export function band(
	c: Curve,
	l: (t: number) => number,
	r: (t: number) => number,
	tol: number,
	constant: boolean
): CurveContour | null {
	const L = sideCurves(c, l, tol, constant);
	const R = sideCurves(c, t => -r(t), tol, constant);
	// A side that collapsed to a point is that point.
	const point = (d: number) => addScaled(c.p0, left(tangentAt(c, 0)), d);
	const lstart = L.length ? L[ 0 ].p0 : point(l(0));
	const lend = L.length ? L[ L.length - 1 ].p3 : lstart;
	const rstart = R.length ? R[ 0 ].p0 : point(-r(0));
	const rend = R.length ? R[ R.length - 1 ].p3 : rstart;

	if (L.length === 0 && R.length === 0) {
		return null;
	}

	const rev = R.slice().reverse().map(s => reverseCurve(s));
	const curves: Curve[] = [ ...L ];

	if (lend.x !== rend.x || lend.y !== rend.y) {
		curves.push(lineCurve(lend, rend));
	}

	curves.push(...rev);

	if (rstart.x !== lstart.x || rstart.y !== lstart.y) {
		curves.push(lineCurve(rstart, lstart));
	}

	return curves.length >= 2 ? close(curves) : null;
}

/**
 * Split a curve where its band could fold over itself: where the radius of
 * curvature gets below the half width, until each such piece turns by at
 * most 15°. Curves that stay flatter than the stroke keep one band.
 */
export function gentle(c: Curve, depth: number, reach: number): Curve[] {
	if (c.line || depth >= 12) {
		return [ c ];
	}

	const turn = (a: number, b: number) => Math.acos(Math.max(
		-1,
		Math.min(1, dotT(c, a, b))
	));

	// Total turn (sampled): a band turning more than 90° could cross itself.
	let total = 0;

	for (let i = 0; i < 8; i++) {
		total += turn(i / 8, (i + 1) / 8);
	}

	let kmax = 0;

	for (let i = 0; i <= 16; i++) {
		kmax = Math.max(kmax, Math.abs(curvatureAt(c, i / 16)) || Infinity);
	}

	const flat = kmax * reach < 0.8;

	if (total <= (flat ? Math.PI / 2 : Math.PI / 12)) {
		return [ c ];
	}

	const [ p, q ] = splitCurve(c, 0.5);

	return [ ...gentle(p, depth + 1, reach), ...gentle(q, depth + 1, reach) ];
}
