/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { curveLength, curveParamAtLength } from "../geometry/curve/length.js";
import { derivativeAt, pointAt } from "../geometry/curve/evaluate.js";
import type { CurveContour } from "../geometry/types.js";
import type { Vector } from "../types.js";
import type { ContourSample } from "./types.js";

/** Arc length of each curve of a contour. */
export function curveLengths(contour: CurveContour): number[] {
	return contour.curves.map(c => curveLength(c));
}

/**
 * `count` points evenly spaced by arc length along a contour, from its
 * start; for an open contour the last point is its end (`count + 1` points
 * in all), for a closed one the samples stop one step short of the start.
 * Where a sample falls on a corner the tangent is the bisector of the two
 * sides.
 */
export function sampleContour(
	contour: CurveContour,
	count: number
): ContourSample[] {
	const lengths = curveLengths(contour);
	const total = lengths.reduce((a, b) => a + b, 0);
	const curves = contour.curves;
	const out: ContourSample[] = [];

	if (curves.length === 0 || !(total > 0)) {
		return out;
	}

	const n = contour.closed ? count : count + 1;
	let ci = 0;
	let before = 0;

	for (let k = 0; k < n; k++) {
		const s = Math.min(total, (k * total) / count);

		while (ci < curves.length - 1 && before + lengths[ ci ] < s) {
			before += lengths[ ci ];
			ci++;
		}

		const c = curves[ ci ];
		const local = s - before;
		const t = lengths[ ci ] > 0 ? curveParamAtLength(c, local) : 0;

		out.push({
			point: k === 0 ? contour.start : pointAt(c, t),
			tangent: tangentAround(contour, ci, t, local, lengths[ ci ]),
			length: s
		});
	}

	return out;
}

/**
 * Unit tangent at `t` of curve `ci`, averaged with the neighbour at a joint.
 */
function tangentAround(
	contour: CurveContour,
	ci: number,
	t: number,
	local: number,
	length: number
): Vector {
	const curves = contour.curves;
	const eps = Math.max(1e-9, length * 1e-9);
	const here = unitTangent(curves[ ci ], t);

	let other: Vector | null = null;

	if (local <= eps) {
		const prev = ci > 0
			? curves[ ci - 1 ]
			: contour.closed ? curves[ curves.length - 1 ] : null;

		other = prev ? unitTangent(prev, 1) : null;
	} else if (local >= length - eps) {
		const next = ci < curves.length - 1
			? curves[ ci + 1 ]
			: contour.closed ? curves[ 0 ] : null;

		other = next ? unitTangent(next, 0) : null;
	}

	if (!other) {
		return here;
	}

	const x = here.x + other.x;
	const y = here.y + other.y;
	const l = Math.hypot(x, y);

	return l > 1e-9
		? {
			x: x / l,
			y: y / l
		}
		: here;
}

/** Unit tangent of a curve, robust at degenerate end handles. */
export function unitTangent(
	c: Parameters<typeof pointAt>[ 0 ],
	t: number
): Vector {
	let d = derivativeAt(c, t);
	let l = Math.hypot(d.x, d.y);

	if (l < 1e-12) {
		// Zero handle: look a little way in.
		d = derivativeAt(c, t < 0.5 ? t + 1e-3 : t - 1e-3);
		l = Math.hypot(d.x, d.y);
	}

	if (l < 1e-12) {
		d = {
			x: c.p3.x - c.p0.x,
			y: c.p3.y - c.p0.y
		};

		l = Math.hypot(d.x, d.y) || 1;
	}

	return {
		x: d.x / l,
		y: d.y / l
	};
}

/**
 * Points along a contour that always include its corners (joints turning
 * more than `cornerAngle` degrees) and the ends of open contours, spaced
 * evenly by arc length between them. `count(length, curves)` gives the
 * number of intervals for each stretch between corners (at least 1); with
 * `even`, a closed contour gets an even total (one more interval on the
 * longest stretch when needed). A contour without corners is one stretch
 * from its start.
 */
export function sampleBetweenCorners(
	contour: CurveContour,
	count: (length: number, curves: number) => number,
	options: {
		even?: boolean;
		cornerAngle?: number;
	} = {}
): ContourSample[] {
	const curves = contour.curves;
	const n = curves.length;

	if (n === 0) {
		return [];
	}

	const limit = Math.cos(((options.cornerAngle ?? 10) * Math.PI) / 180);
	const lengths = curveLengths(contour);

	// Corners: joint `i` is the start of curve `i`.
	const corner = (i: number): boolean => {
		if (i === 0 && !contour.closed) {
			return true;
		}

		const a = unitTangent(curves[ (i + n - 1) % n ], 1);
		const b = unitTangent(curves[ i ], 0);

		return a.x * b.x + a.y * b.y < limit;
	};

	const corners: number[] = [];

	for (let i = 0; i < n; i++) {
		if (corner(i)) {
			corners.push(i);
		}
	}

	if (corners.length === 0) {
		corners.push(0);
	}

	// Stretches: runs of curves from one corner to the next.
	const spans: number[][] = [];

	for (let k = 0; k < corners.length; k++) {
		const from = corners[ k ];

		const to = k + 1 < corners.length
			? corners[ k + 1 ]
			: contour.closed ? corners[ 0 ] + n : n;

		const span: number[] = [];

		for (let i = from; i < to; i++) {
			span.push(i % n);
		}

		spans.push(span);
	}

	const spanLength = spans.map(s => s.reduce((a, i) => a + lengths[ i ], 0));

	const counts = spans.map((s, k) => Math.max(
		1,
		Math.round(count(spanLength[ k ], s.length))
	));

	if (options.even
		&& contour.closed
		&& counts.reduce((a, b) => a + b, 0) % 2 === 1) {
		let longest = 0;

		for (let k = 1; k < spans.length; k++) {
			if (spanLength[ k ] / counts[ k ] > spanLength[ longest ] / counts[ longest ]) {
				longest = k;
			}
		}

		counts[ longest ]++;
	}

	const out: ContourSample[] = [];
	let before = 0;

	spans.forEach((span, k) => {
		const total = spanLength[ k ];
		let ci = 0;
		let done = 0;

		for (let j = 0; j < counts[ k ]; j++) {
			const s = (j * total) / counts[ k ];

			while (ci < span.length - 1 && done + lengths[ span[ ci ] ] < s) {
				done += lengths[ span[ ci ] ];
				ci++;
			}

			const index = span[ ci ];
			const c = curves[ index ];
			const local = s - done;

			const t = j === 0 || !(lengths[ index ] > 0)
				? 0
				: curveParamAtLength(c, local);

			out.push({
				point: j === 0 ? c.p0 : pointAt(c, t),
				tangent: tangentAround(
					contour,
					index,
					t,
					j === 0 ? 0 : local,
					lengths[ index ]
				),
				length: before + s
			});
		}

		before += total;
	});

	if (!contour.closed) {
		const last = curves[ n - 1 ];

		out.push({
			point: last.p3,
			tangent: unitTangent(last, 1),
			length: before
		});
	}

	return out;
}
