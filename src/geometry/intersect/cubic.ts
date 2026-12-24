/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { curveControlBounds } from "../curve/bounds.js";
import { pointAt, derivativeAt } from "../curve/evaluate.js";
import { monotoneBreaks } from "../curve/extrema.js";
import { isFlat } from "../curve/flatness.js";
import { subCurve } from "../curve/split.js";
import type { Curve } from "../types.js";
import { lineLine } from "./line.js";

import type { CurveHit, Piece } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * A piece's control box, computed once (subdivision keeps testing the same
 * piece against many).
 */
function pieceBox(p: Piece) {
	if (!p.box) {
		const { p0, p1, p2, p3 } = p.c;

		p.box = {
			x0: Math.min(p0.x, p1.x, p2.x, p3.x),
			y0: Math.min(p0.y, p1.y, p2.y, p3.y),
			x1: Math.max(p0.x, p1.x, p2.x, p3.x),
			y1: Math.max(p0.y, p1.y, p2.y, p3.y)
		};
	}

	return p.box;
}

export function boxOf(c: Curve) {
	const b = curveControlBounds(c);

	return {
		x0: b.x,
		y0: b.y,
		x1: b.x + b.width,
		y1: b.y + b.height
	};
}

export function cubicCubicPieces(
	A: Piece,
	B: Piece,
	eps: number,
	out: CurveHit[],
	depth: number,
	slack = eps
): void {
	// Pieces are plain cubics here (arcs are passed as their approximation), so
	// the control box bounds them.
	const ba = pieceBox(A);
	const bb = pieceBox(B);

	if (ba.x0 > bb.x1 + slack
		|| bb.x0 > ba.x1 + slack
		|| ba.y0 > bb.y1 + slack
		|| bb.y0 > ba.y1 + slack) {
		return;
	}

	const flatA = isFlat(A.c, eps);
	const flatB = isFlat(B.c, eps);

	if ((flatA && flatB) || depth > 48) {
		const la: Curve = {
			...A.c,
			line: true
		};

		const lb: Curve = {
			...B.c,
			line: true
		};

		for (const h of lineLine(la, lb)) {
			out.push({
				ta: A.t0 + (A.t1 - A.t0) * h.ta,
				tb: B.t0 + (B.t1 - B.t0) * h.tb,
				point: h.point
			});
		}

		return;
	}

	const sa = Math.max(ba.x1 - ba.x0, ba.y1 - ba.y0);
	const sb = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0);

	if ((sa >= sb && !flatA) || flatB) {
		const m = (A.t0 + A.t1) / 2;
		const [ l, r ] = halves(A.c);

		cubicCubicPieces(
			{ c: l, t0: A.t0, t1: m },
			B,
			eps,
			out,
			depth + 1,
			slack
		);
		cubicCubicPieces(
			{ c: r, t0: m, t1: A.t1 },
			B,
			eps,
			out,
			depth + 1,
			slack
		);
	} else {
		const m = (B.t0 + B.t1) / 2;
		const [ l, r ] = halves(B.c);

		cubicCubicPieces(
			A,
			{ c: l, t0: B.t0, t1: m },
			eps,
			out,
			depth + 1,
			slack
		);
		cubicCubicPieces(
			A,
			{ c: r, t0: m, t1: B.t1 },
			eps,
			out,
			depth + 1,
			slack
		);
	}
}

function halves(c: Curve): [ Curve, Curve ] {
	const mid = (a: Vector, b: Vector) => ({
		x: (a.x + b.x) / 2,
		y: (a.y + b.y) / 2
	});

	const p01 = mid(c.p0, c.p1);
	const p12 = mid(c.p1, c.p2);
	const p23 = mid(c.p2, c.p3);
	const p012 = mid(p01, p12);
	const p123 = mid(p12, p23);
	const m = mid(p012, p123);

	return [
		{ p0: c.p0, p1: p01, p2: p012, p3: m },
		{ p0: m, p1: p123, p2: p23, p3: c.p3 }
	];
}

/** Newton refinement of `A(s) = B(t)`. */
export function refine(a: Curve, b: Curve, h: CurveHit): CurveHit {
	let s = h.ta;
	let t = h.tb;
	let best = dist(pointAt(a, s), pointAt(b, t));
	let bs = s;
	let bt = t;

	for (let i = 0; i < 12; i++) {
		const pa = pointAt(a, s);
		const pb = pointAt(b, t);
		const da = derivativeAt(a, s);
		const db = derivativeAt(b, t);
		const fx = pa.x - pb.x;
		const fy = pa.y - pb.y;
		const det = da.x * -db.y - da.y * -db.x;

		if (Math.abs(det) < 1e-300) {
			break;
		}

		const ds = (fx * -db.y - fy * -db.x) / det;
		const dt = (da.x * fy - da.y * fx) / det;

		s = Math.min(1, Math.max(0, s - ds));
		t = Math.min(1, Math.max(0, t - dt));

		const e = dist(pointAt(a, s), pointAt(b, t));

		if (e < best) {
			best = e;
			bs = s;
			bt = t;
		}

		if (e === 0 || (Math.abs(ds) < 1e-15 && Math.abs(dt) < 1e-15)) {
			break;
		}
	}

	const pa = pointAt(a, bs);
	const pb = pointAt(b, bt);

	return {
		ta: bs,
		tb: bt,
		point: { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 }
	};
}

export function monoPieces(c: Curve): Piece[] {
	const ts = monotoneBreaks(c);
	const out: Piece[] = [];

	for (let i = 0; i + 1 < ts.length; i++) {
		out.push({
			c: subCurve(c, ts[ i ], ts[ i + 1 ]),
			t0: ts[ i ],
			t1: ts[ i + 1 ]
		});
	}

	return out;
}

export function cubicCubic(a: Curve, b: Curve, eps: number): CurveHit[] {
	const raw: CurveHit[] = [];
	// Arcs are located on their cubic approximation (allowing for its error),
	// then refined on the exact arc.
	const slack = Math.max(eps, arcSlack(a), arcSlack(b));

	const plain = (p: Piece): Piece => p.c.arc
		? {
			c: { p0: p.c.p0, p1: p.c.p1, p2: p.c.p2, p3: p.c.p3 },
			t0: p.t0,
			t1: p.t1
		}
		: p;

	const pas = monoPieces(a).map(plain);
	const pbs = monoPieces(b).map(plain);
	// Subdivision only seeds Newton's refinement below, so it stops once both
	// pieces are flat to
	// a small fraction of the curves' size rather than to `eps`; the refined
	// hits are then
	// checked against `eps` by the caller.
	const ba = boxOf(a);
	const bb = boxOf(b);

	const size = Math.max(
		ba.x1 - ba.x0,
		ba.y1 - ba.y0,
		bb.x1 - bb.x0,
		bb.y1 - bb.y0
	);

	const flat = Math.max(eps, size * 1e-6);

	for (const pa of pas) {
		for (const pb of pbs) {
			cubicCubicPieces(pa, pb, flat, raw, 0, Math.max(slack, flat));
		}
	}

	return raw.map(h => refine(a, b, h));
}

/**
 * Largest distance between an arc and its stored cubic approximation (0 for
 * other curves).
 */
function arcSlack(c: Curve): number {
	if (!c.arc) {
		return 0;
	}

	// Radial error of the standard approximation: ≈ 2.7e-4 · r for a quarter
	// turn, ∝ sweep⁶.
	const r = Math.max(c.arc.rx, c.arc.ry);

	return r * 3e-4 * Math.pow(
		Math.abs(c.arc.sweep) / (Math.PI / 2),
		6
	) + 1e-12 * r;
}
