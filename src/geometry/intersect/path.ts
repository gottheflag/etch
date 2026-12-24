/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { lineCurve } from "../convert/make.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { derivativeAt as derivative, pointAt } from "../curve/evaluate.js";
import type { Curve, CurvePath, PathInput, PathLocation } from "../types.js";
import { boxOf } from "./cubic.js";
import { intersectCurves } from "./curves.js";
import type { IntersectOptions } from "./options.js";
import { overlappingPairs } from "./pairs.js";
import { selfIntersectCurve } from "./self.js";

import type { Hit, PathIntersection, Ref } from "./types.js";
import { dist } from "../../math/vector.js";

function refs(path: CurvePath): Ref[] {
	const out: Ref[] = [];

	path.forEach((ct, ci) => ct.curves.forEach((c, i) => out.push({
		contour: ci,
		curve: i,
		c,
		box: boxOf(c)
	})));

	return out;
}

function pathEps(paths: CurvePath[]): number {
	let m = 1;

	for (const p of paths) {
		for (const c of p) {
			for (const s of c.curves) {
				m = Math.max(
					m,
					Math.abs(s.p0.x),
					Math.abs(s.p0.y),
					Math.abs(s.p3.x),
					Math.abs(s.p3.y)
				);
			}
		}
	}

	return m * 1e-9;
}

/**
 * Intersections between two paths, or the self-intersections of one path
 * when `b` is omitted (crossings between its contours, between curves of the
 * same contour, and loops inside single curves). Shared joints between
 * consecutive curves of a contour are not reported.
 *
 * Useful for snapping to intersections and for knife/scissors tools.
 */
export function intersections(
	a: PathInput,
	b?: PathInput | null,
	options: IntersectOptions = {}
): PathIntersection[] {
	const pa = toCurvePath(a);
	const pb = b === undefined || b === null ? null : toCurvePath(b);
	const eps = options.tolerance ?? pathEps(pb ? [ pa, pb ] : [ pa ]);
	const ra = refs(pa);
	const out: Hit[] = [];

	if (pb) {
		for (const [ x, y ] of overlappingPairs(ra, refs(pb), eps)) {
			for (const h of intersectCurves(x.c, y.c, { tolerance: eps })) {
				out.push({
					point: h.point,
					a: { contour: x.contour, curve: x.curve, t: h.ta },
					b: { contour: y.contour, curve: y.curve, t: h.tb },
					...(h.overlap ? { overlap: true } : {})
				});
			}
		}

		return classify(uniqueHits(out, pa, pb, eps), pa, pb);
	}

	for (const r of ra) {
		for (const h of selfIntersectCurve(r.c, { tolerance: eps })) {
			out.push({
				point: h.point,
				a: { contour: r.contour, curve: r.curve, t: h.ta },
				b: { contour: r.contour, curve: r.curve, t: h.tb }
			});
		}
	}

	for (const [ x0, y0 ] of overlappingPairs(ra, null, eps)) {
		const [ x, y ] = (x0.contour < y0.contour || (x0.contour === y0.contour && x0.curve < y0.curve))
			? [ x0, y0 ]
			: [ y0, x0 ];

		const ct = pa[ x.contour ];
		const n = ct.curves.length;
		const sameContour = x.contour === y.contour;
		const consecutive = sameContour && y.curve === x.curve + 1;

		const wrap = sameContour
			&& x.curve === 0
			&& y.curve === n - 1
			&& (ct.closed || near(ct.curves[ n - 1 ].p3, ct.start, eps));

		for (const h of intersectCurves(x.c, y.c, { tolerance: eps })) {
			if (consecutive && h.ta === 1 && h.tb === 0) {
				continue;
			}

			if (wrap && h.ta === 0 && h.tb === 1) {
				continue;
			}

			out.push({
				point: h.point,
				a: { contour: x.contour, curve: x.curve, t: h.ta },
				b: { contour: y.contour, curve: y.curve, t: h.tb },
				...(h.overlap ? { overlap: true } : {})
			});
		}
	}

	return classify(uniqueHits(out, pa, pa, eps), pa, pa);
}

/**
 * Move `t = 1` locations to `t = 0` of the following curve so equal points
 * compare equal.
 */
function canonical(
	loc: PathLocation,
	path: CurvePath,
	eps: number
): PathLocation {
	if (loc.t < 1) {
		return loc;
	}

	const ct = path[ loc.contour ];
	const n = ct.curves.length;

	if (loc.curve + 1 < n) {
		return {
			contour: loc.contour,
			curve: loc.curve + 1,
			t: 0
		};
	}

	if (ct.closed || near(ct.curves[ n - 1 ].p3, ct.start, eps)) {
		return {
			contour: loc.contour,
			curve: 0,
			t: 0
		};
	}

	return loc;
}

function uniqueHits(
	hits: Hit[],
	pa: CurvePath,
	pb: CurvePath,
	eps: number
): Hit[] {
	const out: Hit[] = [];
	const key = (l: PathLocation) => `${l.contour}:${l.curve}:${l.t === 0 ? 0 : l.t.toFixed(9)}`;
	const seen = new Map<string, Hit>();

	for (const h of hits) {
		const a = canonical(h.a, pa, eps);
		const b = canonical(h.b, pb, eps);
		let k = `${key(a)}|${key(b)}`;

		if (pa === pb && seen.has(`${key(b)}|${key(a)}`)) {
			k = `${key(b)}|${key(a)}`;
		}

		const prev = seen.get(k);

		if (prev) {
			if (h.overlap) {
				prev.overlap = true;
			}

			continue;
		}

		if (pa === pb && key(a) === key(b)) {
			continue;
		}

		// The same crossing reported through two curves meeting at a joint.
		const same = out.find(o => dist(o.point, h.point) <= eps * 64);

		if (same) {
			if (h.overlap) {
				same.overlap = true;
			}

			continue;
		}

		const v: Hit = {
			point: h.point,
			a,
			b,
			...(h.overlap ? { overlap: true } : {})
		};

		seen.set(k, v);
		out.push(v);
	}

	return out;
}

const near = (a: Vector, b: Vector, eps: number) => dist(a, b) <= eps;

/**
 * The curves of a contour, with the implicit closing segment of a closed
 * contour.
 */
function contourCurves(path: CurvePath, contour: number): Curve[] {
	const c = path[ contour ];

	if (!c.closed || c.curves.length === 0) {
		return c.curves;
	}

	const last = c.curves[ c.curves.length - 1 ].p3;

	return last.x === c.start.x && last.y === c.start.y
		? c.curves
		: [ ...c.curves, lineCurve(last, c.start) ];
}

/**
 * Directions in which the outline leaves `point` (one or two rays), probed a
 * short distance away so that tangential contact is told apart from crossing
 * by the curvature, not only by the first derivative.
 */
function rays(path: CurvePath, loc: PathLocation, point: Vector): Vector[] {
	const curves = contourCurves(path, loc.contour);

	const closed = path[ loc.contour ].closed
		|| (curves.length > 0
			&& near(
				curves[ curves.length - 1 ].p3,
				path[ loc.contour ].start,
				0
			));

	const n = curves.length;
	const out: Vector[] = [];

	const probe = (i: number, t: number, dir: 1 | -1) => {
		// Step off joints onto the neighbouring curve.
		if (dir > 0 && t >= 1) {
			if (i + 1 < n) {
				i++;
				t = 0;
			} else if (closed) {
				i = 0;
				t = 0;
			} else {
				return;
			}
		}

		if (dir < 0 && t <= 0) {
			if (i > 0) {
				i--;
				t = 1;
			} else if (closed) {
				i = n - 1;
				t = 1;
			} else {
				return;
			}
		}

		const c = curves[ i ];
		// A short step along the curve: a fixed fraction of its control-polygon
		// length.
		const span = dist(c.p0, c.p1) + dist(c.p1, c.p2) + dist(c.p2, c.p3);

		if (!(span > 0)) {
			return;
		}

		const v = derivative(c, t);
		const speed = Math.hypot(v.x, v.y);

		const dt = speed > span * 1e-6
			? Math.min(0.01, span * 1e-4 / speed)
			: 1e-3;

		const s = dir > 0 ? Math.min(1, t + dt) : Math.max(0, t - dt);
		const q = pointAt(c, s);

		const d = {
			x: q.x - point.x,
			y: q.y - point.y
		};

		const l = Math.hypot(d.x, d.y);

		if (l > 0) {
			out.push({ x: d.x / l, y: d.y / l });
		}
	};

	probe(loc.curve, loc.t, 1);
	probe(loc.curve, loc.t, -1);

	return out;
}

function classify(
	hits: Hit[],
	pa: CurvePath,
	pb: CurvePath
): PathIntersection[] {
	return hits.map(h => {
		if (h.overlap) {
			return {
				...h,
				kind: "overlap"
			};
		}

		const ra = rays(pa, h.a, h.point);
		const rb = rays(pb, h.b, h.point);

		if (ra.length < 2 || rb.length < 2) {
			return {
				...h,
				kind: "endpoint"
			};
		}

		// Angles measured counter-clockwise from A's first ray; B crosses A
		// when its two rays
		// fall on different sides of A's two rays.
		const angle = (v: Vector) => {
			const a = Math.atan2(
				ra[ 0 ].x * v.y - ra[ 0 ].y * v.x,
				ra[ 0 ].x * v.x + ra[ 0 ].y * v.y
			);

			return a < 0 ? a + 2 * Math.PI : a;
		};

		const sector = angle(ra[ 1 ]);

		const inside = (v: Vector) => {
			const a = angle(v);

			return a > 0 && a < sector;
		};

		return {
			...h,
			kind: inside(rb[ 0 ]) !== inside(rb[ 1 ]) ? "crossing" : "tangent"
		};
	});
}
