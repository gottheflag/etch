/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { arcLineHits } from "../arc/line-hits.js";
import { pointAt } from "../curve/evaluate.js";
import { coefficients, cubicRoots } from "../curve/roots.js";
import type { Curve } from "../types.js";
import type { CurveHit } from "./types.js";

export function lineLine(a: Curve, b: Curve): CurveHit[] {
	const r = {
		x: a.p3.x - a.p0.x,
		y: a.p3.y - a.p0.y
	};

	const s = {
		x: b.p3.x - b.p0.x,
		y: b.p3.y - b.p0.y
	};

	const den = r.x * s.y - r.y * s.x;
	const rl = Math.hypot(r.x, r.y);
	const sl = Math.hypot(s.x, s.y);

	if (rl === 0 || sl === 0 || Math.abs(den) <= 1e-14 * rl * sl) {
		return [];
	}

	const qp = {
		x: b.p0.x - a.p0.x,
		y: b.p0.y - a.p0.y
	};

	const t = (qp.x * s.y - qp.y * s.x) / den;
	const u = (qp.x * r.y - qp.y * r.x) / den;
	const slackA = 1e-12;
	const slackB = 1e-12;

	if (t < -slackA || t > 1 + slackA || u < -slackB || u > 1 + slackB) {
		return [];
	}

	const tc = Math.min(1, Math.max(0, t));
	const uc = Math.min(1, Math.max(0, u));

	return [
		{
			ta: tc,
			tb: uc,
			point: { x: a.p0.x + r.x * tc, y: a.p0.y + r.y * tc }
		}
	];
}

/** Line × arc: exact (a quadratic on the unit circle). */
function lineArc(line: Curve, c: Curve, eps: number): CurveHit[] {
	const A = line.p0;
	const B = line.p3;

	const d = {
		x: B.x - A.x,
		y: B.y - A.y
	};

	const l = Math.hypot(d.x, d.y);

	if (l === 0) {
		return [];
	}

	const out: CurveHit[] = [];

	for (const h of arcLineHits(c.arc!, A, d)) {
		if (h.s < -eps / l || h.s > 1 + eps / l) {
			continue;
		}

		const tb = h.t;
		const p = pointAt(c, tb);

		out.push({ ta: Math.min(1, Math.max(0, h.s)), tb, point: p });
	}

	return out;
}

export function lineCubic(line: Curve, c: Curve, eps: number): CurveHit[] {
	if (c.arc) {
		return lineArc(line, c, eps);
	}

	const A = line.p0;
	const B = line.p3;
	const dx = B.x - A.x;
	const dy = B.y - A.y;
	const l2 = dx * dx + dy * dy;

	if (l2 === 0) {
		return [];
	}

	const l = Math.sqrt(l2);
	// Signed distance (times |AB|) of the cubic to the line: cubic polynomial
	// in t.
	const f = (p: Vector) => (p.x - A.x) * dy - (p.y - A.y) * dx;
	const [ a, b, cc, d ] = coefficients(f(c.p0), f(c.p1), f(c.p2), f(c.p3));
	const m = Math.max(Math.abs(a), Math.abs(b), Math.abs(cc), Math.abs(d));

	if (m <= eps * l) {
		return [];
	} // cubic lies on the line: overlap, handled by endpoint events

	const out: CurveHit[] = [];
	const slack = 1e-9;

	for (const t of cubicRoots(a, b, cc, d)) {
		if (!(t >= -slack && t <= 1 + slack)) {
			continue;
		}

		const tc = Math.min(1, Math.max(0, t));
		const p = pointAt(c, tc);
		const u = ((p.x - A.x) * dx + (p.y - A.y) * dy) / l2;

		if (u < -eps / l || u > 1 + eps / l) {
			continue;
		}

		out.push({ ta: Math.min(1, Math.max(0, u)), tb: tc, point: p });
	}

	return out;
}
