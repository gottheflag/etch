/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { subCurve, reverseCurve } from "../../geometry/curve/split.js";
import type { CurveContour, Curve } from "../../geometry/types.js";
import type { Directed, Arrangement } from "../types.js";

/**
 * A loop as a contour, with merged pieces, plus where each resulting curve
 * comes from (`null` for a line merged from several sources).
 */
export function loopContour(
	loop: Directed[],
	arr: Arrangement
): { contour: CurveContour; origins: Array<Directed | null> } {
	const merged = merge(loop, arr);

	return {
		contour: toContour(merged, arr),
		origins: merged.map(d => d.origin.source >= 0 ? d : null)
	};
}

/**
 * Merge consecutive pieces that are adjacent parts of the same source curve, or
 * collinear lines.
 */
export function merge(loop: Directed[], arr: Arrangement): Directed[] {
	const joinable = (a: Directed, b: Directed): boolean => {
		if (a.origin.source >= 0
			&& a.origin.source === b.origin.source
			&& a.reversed === b.reversed) {
			return a.reversed
				? a.origin.t0 === b.origin.t1
				: a.origin.t1 === b.origin.t0;
		}

		if (a.curve.line && b.curve.line) {
			const d1 = {
				x: a.curve.p3.x - a.curve.p0.x,
				y: a.curve.p3.y - a.curve.p0.y
			};

			const d2 = {
				x: b.curve.p3.x - b.curve.p0.x,
				y: b.curve.p3.y - b.curve.p0.y
			};

			const l1 = Math.hypot(d1.x, d1.y);
			const l2 = Math.hypot(d2.x, d2.y);

			return Math.abs(d1.x * d2.y - d1.y * d2.x) <= 1e-12 * l1 * l2
				&& d1.x * d2.x + d1.y * d2.y > 0;
		}

		return false;
	};

	const join = (a: Directed, b: Directed): Directed => {
		const sameSource = a.origin.source >= 0
			&& a.origin.source === b.origin.source
			&& a.reversed === b.reversed
			&& (a.reversed
				? a.origin.t0 === b.origin.t1
				: a.origin.t1 === b.origin.t0);

		if (sameSource) {
			const src = arr.sources[ a.origin.source ];
			const t0 = a.reversed ? b.origin.t0 : a.origin.t0;
			const t1 = a.reversed ? a.origin.t1 : b.origin.t1;
			let c = t0 === 0 && t1 === 1 ? { ...src } : subCurve(src, t0, t1);

			if (a.reversed) {
				c = reverseCurve(c);
			}

			c.p0 = a.curve.p0;
			c.p3 = b.curve.p3;

			return {
				curve: c,
				from: a.from,
				to: b.to,
				origin: { source: a.origin.source, t0, t1 },
				reversed: a.reversed
			};
		}

		const c: Curve = {
			p0: a.curve.p0,
			p1: {
				x: a.curve.p0.x + (b.curve.p3.x - a.curve.p0.x) / 3,
				y: a.curve.p0.y + (b.curve.p3.y - a.curve.p0.y) / 3
			},
			p2: {
				x: a.curve.p0.x + 2 * (b.curve.p3.x - a.curve.p0.x) / 3,
				y: a.curve.p0.y + 2 * (b.curve.p3.y - a.curve.p0.y) / 3
			},
			p3: b.curve.p3,
			line: true
		};

		// A merged line no longer maps to a single source range.
		return {
			curve: c,
			from: a.from,
			to: b.to,
			origin: { source: -1, t0: 0, t1: 1 },
			reversed: false
		};
	};

	let items = [ ...loop ];

	if (items.length < 2) {
		return items;
	}

	// Rotate so the loop does not start in the middle of a joinable run.
	for (let r = 0; r < items.length
		&& joinable(items[ items.length - 1 ], items[ 0 ]); r++) {
		items.push(items.shift()!);
	}

	const out: Directed[] = [];

	for (const p of items) {
		const last = out[ out.length - 1 ];

		if (last && joinable(last, p)) {
			out[ out.length - 1 ] = join(last, p);
		} else {
			out.push(p);
		}
	}

	if (out.length > 1
		&& joinable(out[ out.length - 1 ], out[ 0 ])
		&& out.length > 2) {
		out[ 0 ] = join(out.pop()!, out[ 0 ]);
	}

	return out;
}

export function toContour(loop: Directed[], arr: Arrangement): CurveContour {
	const start = arr.nodes[ loop[ 0 ].from ];

	const curves = loop.map(p => ({
		...p.curve,
		p0: arr.nodes[ p.from ],
		p3: arr.nodes[ p.to ]
	}));

	return {
		start: { ...start },
		curves: curves.map(c => ({
			...c,
			p0: { ...c.p0 },
			p1: { ...c.p1 },
			p2: { ...c.p2 },
			p3: { ...c.p3 }
		})),
		closed: true
	};
}
