/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { ArcInfo, Curve } from "../types.js";

/** Largest sweep stored in one curve (the cubic approximation stays tight). */
export const MAX_ARC_SWEEP = Math.PI / 2;

/**
 * The curve for an arc (|sweep| ≤ π/2): exact end points, cubic control
 * points, and the arc attached. `p0`/`p3` may be given to share end points
 * with neighbouring curves bit for bit.
 */
export function arcCurve(a: ArcInfo, p0?: Vector, p3?: Vector): Curve {
	const t0 = a.start;
	const t1 = a.start + a.sweep;
	const k = (4 / 3) * Math.tan(a.sweep / 4);
	const cr = Math.cos(a.rotation);
	const sr = Math.sin(a.rotation);

	const map = (x: number, y: number): Vector => ({
		x: a.center.x + cr * x - sr * y,
		y: a.center.y + sr * x + cr * y
	});

	const c0 = Math.cos(t0);
	const s0 = Math.sin(t0);
	const c1 = Math.cos(t1);
	const s1 = Math.sin(t1);

	return {
		p0: p0 ? p0 : map(a.rx * c0, a.ry * s0),
		p1: map(a.rx * (c0 - k * s0), a.ry * (s0 + k * c0)),
		p2: map(a.rx * (c1 + k * s1), a.ry * (s1 - k * c1)),
		p3: p3 ? p3 : map(a.rx * c1, a.ry * s1),
		arc: {
			center: { ...a.center },
			rx: a.rx,
			ry: a.ry,
			rotation: a.rotation,
			start: a.start,
			sweep: a.sweep
		}
	};
}

/**
 * Curves for an arc of any sweep, split into pieces of at most
 * {@link MAX_ARC_SWEEP} (or `maxSweep`).
 */
export function arcCurves(a: ArcInfo, maxSweep = MAX_ARC_SWEEP): Curve[] {
	const n = Math.max(
		1,
		Math.ceil(Math.abs(a.sweep) / Math.min(maxSweep, MAX_ARC_SWEEP) - 1e-9)
	);

	const out: Curve[] = [];

	for (let i = 0; i < n; i++) {
		const c = arcCurve(
			{ ...a, start: a.start + (a.sweep * i) / n, sweep: a.sweep / n },
			out[ i - 1 ]?.p3
		);

		out.push(c);
	}

	return out;
}
