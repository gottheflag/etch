/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { arcAt, arcD1 } from "../arc/evaluate.js";
import { pointAt } from "../curve/evaluate.js";
import { monotoneBreaks } from "../curve/extrema.js";
import { subCurve } from "../curve/split.js";
import type { Curve, PathInput, FillRule, CurveContour } from "../types.js";
import { asPath, fillCurves } from "./fill-curves.js";
import { nearestPoint } from "./nearest.js";
import type { Mono } from "./types.js";

function monoPieces(curves: Curve[], out: Mono[]): void {
	for (const c of curves) {
		const ts = monotoneBreaks(c);

		for (let i = 0; i + 1 < ts.length; i++) {
			const a = ts[ i ];
			const b = ts[ i + 1 ];
			const pa = a === 0 ? c.p0 : pointAt(c, a);
			const pb = b === 1 ? c.p3 : pointAt(c, b);

			if (pa.y === pb.y) {
				continue;
			} // horizontal pieces never cross a horizontal ray

			if (c.arc) {
				// Monotone in x too: the end points bound it.
				out.push({
					c,
					t0: a,
					t1: b,
					y0: pa.y,
					y1: pb.y,
					minX: Math.min(pa.x, pb.x),
					maxX: Math.max(pa.x, pb.x)
				});
				continue;
			}

			const sub = subCurve(c, a, b);
			const xs = [ sub.p0.x, sub.p1.x, sub.p2.x, sub.p3.x ];

			out.push({
				c,
				t0: a,
				t1: b,
				y0: pa.y,
				y1: pb.y,
				minX: Math.min(...xs),
				maxX: Math.max(...xs)
			});
		}
	}
}

function xAtY(m: Mono, y: number): number {
	const c = m.c;

	if (c.line) {
		const t = (y - c.p0.y) / (c.p3.y - c.p0.y);

		return c.p0.x + (c.p3.x - c.p0.x) * t;
	}

	if (c.arc) {
		// Bisection-safeguarded Newton on the exact arc.
		let a = m.t0;
		let b = m.t1;
		const up = m.y1 > m.y0;
		let t = a + (b - a) * (y - m.y0) / (m.y1 - m.y0);

		for (let i = 0; i < 80; i++) {
			const f = arcAt(c.arc, t).y - y;

			if (f === 0) {
				break;
			}

			if ((f < 0) === up) {
				a = t;
			} else {
				b = t;
			}

			const df = arcD1(c.arc, t).y;
			let nt = df !== 0 ? t - f / df : (a + b) / 2;

			if (!(nt > a && nt < b)) {
				nt = (a + b) / 2;
			}

			if (Math.abs(nt - t) < 1e-15 || b - a < 1e-15) {
				t = nt;
				break;
			}

			t = nt;
		}

		return arcAt(c.arc, t).x;
	}

	// Safeguarded Newton on the monotone piece: y(t) is monotone on [t0, t1].
	const [ ay, by, cy, dy ] = coeffs(c.p0.y, c.p1.y, c.p2.y, c.p3.y);
	let a = m.t0;
	let b = m.t1;
	const up = m.y1 > m.y0;
	let t = a + (b - a) * (y - m.y0) / (m.y1 - m.y0);

	for (let i = 0; i < 60; i++) {
		const f = ((ay * t + by) * t + cy) * t + dy - y;

		if (f === 0) {
			break;
		}

		if ((f < 0) === up) {
			a = t;
		} else {
			b = t;
		}

		const df = (3 * ay * t + 2 * by) * t + cy;
		let nt = df !== 0 ? t - f / df : (a + b) / 2;

		if (!(nt > a && nt < b)) {
			nt = (a + b) / 2;
		}

		if (Math.abs(nt - t) < 1e-15 || b - a < 1e-15) {
			t = nt;
			break;
		}

		t = nt;
	}

	const [ ax, bx, cx, dx ] = coeffs(c.p0.x, c.p1.x, c.p2.x, c.p3.x);

	return ((ax * t + bx) * t + cx) * t + dx;
}

function coeffs(
	p0: number,
	p1: number,
	p2: number,
	p3: number
): [ number, number, number, number ] {
	return [
		-p0 + 3 * p1 - 3 * p2 + p3,
		3 * p0 - 6 * p1 + 3 * p2,
		-3 * p0 + 3 * p1,
		p0
	];
}

/**
 * Precomputed winding-number evaluator for a filled region. Build it once and
 * query many points (as the boolean engine does).
 */
export class WindingIndex {
	private readonly pieces: Mono[] = [];
	private readonly bands: Mono[][] = [];
	private readonly y0: number = 0;
	private readonly bandHeight: number = 1;

	/** @param input Geometry; open contours are implicitly closed. */
	constructor(input: PathInput) {
		for (const c of asPath(input)) {
			monoPieces(fillCurves(c), this.pieces);
		}

		if (this.pieces.length === 0) {
			return;
		}

		// Bucket pieces into horizontal bands so a query only scans nearby
		// pieces.
		let lo = Infinity;
		let hi = -Infinity;

		for (const m of this.pieces) {
			lo = Math.min(lo, m.y0, m.y1);
			hi = Math.max(hi, m.y0, m.y1);
		}

		const count = Math.max(
			1,
			Math.min(1024, Math.ceil(Math.sqrt(this.pieces.length) * 2))
		);

		this.y0 = lo;
		this.bandHeight = (hi - lo) / count || 1;

		for (let i = 0; i < count; i++) {
			this.bands.push([]);
		}

		for (const m of this.pieces) {
			const a = this.band(Math.min(m.y0, m.y1));
			const b = this.band(Math.max(m.y0, m.y1));

			for (let i = a; i <= b; i++) {
				this.bands[ i ].push(m);
			}
		}

		// Rightmost first, so a query stops at the first piece entirely left of
		// it.
		for (const band of this.bands) {
			band.sort((m, n) => n.maxX - m.maxX);
		}
	}

	private band(y: number): number {
		return Math.max(
			0,
			Math.min(
				this.bands.length - 1,
				Math.floor((y - this.y0) / this.bandHeight)
			)
		);
	}

	/**
	 * Winding number of the region around `p` (horizontal ray to +x, half-open
	 * crossing rule). Upward crossings (in y) count `+1`, downward `−1`.
	 */
	winding(p: Vector): number {
		if (this.bands.length === 0) {
			return 0;
		}

		let w = 0;

		for (const m of this.bands[ this.band(p.y) ]) {
			if (m.maxX < p.x) {
				break;
			}

			const up = m.y1 > m.y0;
			const lo = up ? m.y0 : m.y1;
			const hi = up ? m.y1 : m.y0;

			if (p.y < lo || p.y >= hi) {
				continue;
			}

			const x = m.minX > p.x ? Infinity : xAtY(m, p.y);

			if (x > p.x) {
				w += up ? 1 : -1;
			}
		}

		return w;
	}

	/** Whether `p` is inside under `fillRule`. */
	contains(p: Vector, fillRule: FillRule = "nonzero"): boolean {
		const w = this.winding(p);

		return fillRule === "evenodd" ? (w & 1) === 1 : w !== 0;
	}
}

/** Winding number of the geometry around `p`. */
export function windingNumber(input: PathInput, p: Vector): number {
	return new WindingIndex(input).winding(p);
}

/** Whether `p` lies inside the filled geometry. */
export function containsPoint(
	input: PathInput,
	p: Vector,
	fillRule: FillRule = "nonzero"
): boolean {
	return new WindingIndex(input).contains(p, fillRule);
}

/**
 * Whether contour `inner` lies inside contour `outer` (tested with a point of
 * `inner` that is not on `outer`). Useful to pair holes with outer contours.
 */
export function contourContains(
	outer: CurveContour,
	inner: CurveContour
): boolean {
	const idx = new WindingIndex([ outer ]);
	const pts: Vector[] = [ inner.start ];

	for (const s of inner.curves) {
		pts.push(pointAt(s, 0.5), s.p3);
	}

	let inside = 0;
	let outside = 0;

	for (const p of pts) {
		const n = nearestPoint([ outer ], p);

		if (n && n.distance < 1e-9 * (1 + Math.abs(p.x) + Math.abs(p.y))) {
			continue;
		}

		if (idx.winding(p) !== 0) {
			inside++;
		} else {
			outside++;
		}

		if (inside + outside >= 3) {
			break;
		}
	}

	return inside > outside;
}
