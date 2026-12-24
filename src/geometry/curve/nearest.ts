/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { Curve } from "../types.js";
import { pointAt, derivativeAt, secondDerivativeAt } from "./evaluate.js";

/**
 * Nearest point on the curve to `p`: returns the parameter, point and
 * distance. Uses sampling plus Newton refinement on the squared distance.
 */
export function nearestOnCurve(
	c: Curve,
	p: Vector
): { t: number; point: Vector; distance: number } {
	if (c.line) {
		const dx = c.p3.x - c.p0.x;
		const dy = c.p3.y - c.p0.y;
		const l2 = dx * dx + dy * dy;

		const t = l2 > 0
			? Math.min(
				1,
				Math.max(0, ((p.x - c.p0.x) * dx + (p.y - c.p0.y) * dy) / l2)
			)
			: 0;

		const q = {
			x: c.p0.x + dx * t,
			y: c.p0.y + dy * t
		};

		return {
			t,
			point: q,
			distance: Math.hypot(q.x - p.x, q.y - p.y)
		};
	}

	// Sample, then refine every local minimum of the sampled distance inside
	// its bracket (a cubic can have several), so the global nearest point is
	// found.
	const N = 32;

	const d2 = (t: number) => {
		const q = pointAt(c, t);

		return (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
	};

	const ds: number[] = [];

	for (let i = 0; i <= N; i++) {
		ds.push(d2(i / N));
	}

	const refine = (lo: number, hi: number, t: number) => {
		// Newton on the derivative of the squared distance, kept inside [lo,
		// hi]; golden-section steps where Newton does not apply.
		for (let i = 0; i < 40; i++) {
			const q = pointAt(c, t);
			const dq = derivativeAt(c, t);
			const ddq = secondDerivativeAt(c, t);
			const rx = q.x - p.x;
			const ry = q.y - p.y;
			const f = rx * dq.x + ry * dq.y;
			const df = dq.x * dq.x + dq.y * dq.y + rx * ddq.x + ry * ddq.y;

			if (f > 0) {
				hi = Math.min(hi, t);
			} else if (f < 0) {
				lo = Math.max(lo, t);
			} else {
				break;
			}

			let nt = df > 0 ? t - f / df : NaN;

			if (!(nt > lo && nt < hi)) {
				// Golden-section step towards the smaller side.
				const a = lo + 0.381966 * (hi - lo);
				const b = hi - 0.381966 * (hi - lo);

				nt = d2(a) < d2(b) ? a : b;
			}

			if (Math.abs(nt - t) < 1e-15 || hi - lo < 1e-15) {
				t = nt;
				break;
			}

			t = nt;
		}

		return t;
	};

	let t = 0;
	let best = ds[ 0 ];

	if (ds[ N ] < best) {
		best = ds[ N ];
		t = 1;
	}

	for (let i = 0; i <= N; i++) {
		const left = i > 0 ? ds[ i - 1 ] : Infinity;
		const right = i < N ? ds[ i + 1 ] : Infinity;

		if (ds[ i ] > left || ds[ i ] > right) {
			continue;
		}

		const ct = refine(
			Math.max(0, (i - 1) / N),
			Math.min(1, (i + 1) / N),
			i / N
		);

		const dd = d2(ct);

		if (dd < best) {
			best = dd;
			t = ct;
		}
	}

	const q = pointAt(c, t);

	return {
		t,
		point: q,
		distance: Math.hypot(q.x - p.x, q.y - p.y)
	};
}
