/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";
import type { Curve, Deviation, Indexed, PathInput } from "./types.js";
import { toCurvePath } from "./convert/to-curve-path.js";
import { nearestOnCurve } from "./curve/nearest.js";
import { curveBounds } from "./curve/bounds.js";
import { curveLength } from "./curve/length.js";
import { pointAt } from "./curve/evaluate.js";
import type { DeviationOptions } from "./options.js";

function samples(curves: Curve[], step: number): Vector[] {
	const out: Vector[] = [];

	for (const c of curves) {
		const n = Math.min(256, Math.max(4, Math.ceil(curveLength(c) / step)));

		for (let i = 0; i <= n; i++) {
			out.push(pointAt(c, i / n));
		}
	}

	return out;
}

function nearestDistance(p: Vector, curves: Indexed[], best: number): number {
	for (const k of curves) {
		// Skip curves whose box is already farther than the best distance
		// found.
		const dx = Math.max(k.x0 - p.x, 0, p.x - k.x1);
		const dy = Math.max(k.y0 - p.y, 0, p.y - k.y1);

		if (Math.hypot(dx, dy) >= best) {
			continue;
		}

		const d = nearestOnCurve(k.c, p).distance;

		if (d < best) {
			best = d;
		}
	}

	return best;
}

/**
 * How far apart two paths are: the largest distance from a point of one
 * outline to the other outline, both ways (sampled Hausdorff distance).
 * Use it to check that a simplification, fit or repair stayed within its
 * tolerance.
 */
export function deviation(
	a: PathInput,
	b: PathInput,
	options: DeviationOptions = {}
): Deviation {
	const ca = toCurvePath(a).flatMap(c => closed(c));
	const cb = toCurvePath(b).flatMap(c => closed(c));

	const index = (cs: Curve[]): Indexed[] => cs.map(c => {
		const b = curveBounds(c);

		return {
			c,
			x0: b.x,
			y0: b.y,
			x1: b.x + b.width,
			y1: b.y + b.height
		};
	});

	const ia = index(ca);
	const ib = index(cb);
	let size = 0;

	for (const k of [ ...ia, ...ib ]) {
		size = Math.max(size, k.x1 - k.x0, k.y1 - k.y0);
	}

	const step = options.step ?? Math.max(size / 64, 1e-12);

	let at: Vector = {
		x: 0,
		y: 0
	};

	const worst = (pts: Vector[], target: Indexed[]) => {
		let m = 0;

		for (const p of pts) {
			const d = target.length
				? nearestDistance(p, target, Infinity)
				: Infinity;

			if (d > m) {
				m = d;
				at = p;
			}
		}

		return m;
	};

	const aToB = worst(samples(ca, step), ib);
	const atA = at;
	const bToA = worst(samples(cb, step), ia);

	return {
		aToB,
		bToA,
		max: Math.max(aToB, bToA),
		at: aToB >= bToA ? atA : at
	};
}

function closed(
	c: { start: Vector; curves: Curve[]; closed: boolean }
): Curve[] {
	if (!c.closed || c.curves.length === 0) {
		return c.curves;
	}

	const last = c.curves[ c.curves.length - 1 ].p3;

	if (last.x === c.start.x && last.y === c.start.y) {
		return c.curves;
	}

	const a = last;
	const b = c.start;

	return [
		...c.curves,
		{
			p0: a,
			p1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
			p2: { x: a.x + 2 * (b.x - a.x) / 3, y: a.y + 2 * (b.y - a.y) / 3 },
			p3: b,
			line: true
		}
	];
}
