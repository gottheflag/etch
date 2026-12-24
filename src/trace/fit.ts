/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { fitCurve } from "../edit/fit/curve.js";
import { pointAt } from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import type { CurvePath, Curve, CurveContour } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { polygonArea } from "./polygon.js";
import type { FitTraceOptions } from "./options.js";
import { primitivePath } from "./primitives/path.js";
import { detectPrimitive } from "./primitives/detect.js";
import { simplifyLoop } from "./primitives/polygon.js";

/**
 * Fit curves to traced polygons (orientation kept: outer boundaries positive,
 * holes negative).
 */
export function fitOutlines(
	polygons: readonly Vector[][],
	options: FitTraceOptions = {}
): CurvePath {
	const tol = options.tolerance ?? 0.5;
	const minArea = options.minArea ?? 4;
	const out: CurvePath = [];

	for (const poly of polygons) {
		const a = polygonArea(poly);

		if (Math.abs(a) < minArea) {
			continue;
		}

		if (options.shapes) {
			const prim = detectPrimitive(poly, options.shapeTolerance ?? 1);

			if (prim) {
				out.push(...primitivePath(prim, a > 0));
				continue;
			}
		}

		const c = fitLoop(
			poly,
			tol,
			options.smoothing ?? 0.5,
			options.cornerAngle ?? 60
		);

		if (c.curves.length) {
			out.push(c);
		}
	}

	return out;
}

/**
 * Position at arc-length offset `s` from vertex `i` of a closed polygon
 * (negative goes backwards).
 */
function along(poly: readonly Vector[], i: number, s: number): Vector {
	const n = poly.length;
	const dir = s < 0 ? -1 : 1;
	let rest = Math.abs(s);
	let k = i;

	for (let guard = 0; guard < n; guard++) {
		const a = poly[ k ];
		const j = (k + dir + n) % n;
		const b = poly[ j ];
		const l = Math.hypot(b.x - a.x, b.y - a.y);

		if (l >= rest) {
			const t = l > 0 ? rest / l : 0;

			return {
				x: a.x + (b.x - a.x) * t,
				y: a.y + (b.y - a.y) * t
			};
		}

		rest -= l;
		k = j;
	}

	return poly[ k ];
}

const lineOf = (a: Vector, b: Vector): Curve => ({
	p0: { ...a },
	p1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
	p2: { x: a.x + (2 * (b.x - a.x)) / 3, y: a.y + (2 * (b.y - a.y)) / 3 },
	p3: { ...b },
	line: true
});

/**
 * Move a curve's end, carrying its handle along (a line keeps its handles on
 * the chord).
 */
export function moveEnd(c: Curve, end: "p0" | "p3", to: Vector): void {
	const handle = end === "p0" ? "p1" : "p2";
	const dx = to.x - c[ end ].x;
	const dy = to.y - c[ end ].y;

	c[ end ] = { ...to };

	if (c.line) {
		c.p1 = {
			x: c.p0.x + (c.p3.x - c.p0.x) / 3,
			y: c.p0.y + (c.p3.y - c.p0.y) / 3
		};
		c.p2 = {
			x: c.p0.x + (2 * (c.p3.x - c.p0.x)) / 3,
			y: c.p0.y + (2 * (c.p3.y - c.p0.y)) / 3
		};
	} else {
		c[ handle ] = {
			x: c[ handle ].x + dx,
			y: c[ handle ].y + dy
		};
	}
}

/**
 * Fit one traced loop: corners found on the polygon (the turn between the
 * arms a few pixels away, so a raster's rounding does not hide them),
 * straight runs fitted by least squares with their corners rebuilt as line
 * intersections (pixel-aligned corners come out sharp, not chamfered),
 * curved runs fitted with cubics between exact corners.
 */
export function fitLoop(
	poly: readonly Vector[],
	tol: number,
	smoothing: number,
	cornerAngle: number
): CurveContour {
	const w = Math.max(3, 4 * tol);
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	let perimeter = 0;

	poly.forEach((p, i) => {
		x0 = Math.min(x0, p.x);
		y0 = Math.min(y0, p.y);
		x1 = Math.max(x1, p.x);
		y1 = Math.max(y1, p.y);

		const q = poly[ (i + 1) % poly.length ];

		perimeter += Math.hypot(q.x - p.x, q.y - p.y);
	});

	// Loops only a few pixels around are too small for corner detection and
	// curve fitting: keep their outline as lines.
	const lines = () => loopOfLines(simplifyLoop(poly, tol));

	if (perimeter < 4 * w) {
		return lines();
	}

	const c = fitLoopCurves(poly, tol, smoothing, cornerAngle, w);
	// A fit that strays from the outline (it can, on loops only a few pixels
	// across) is worse than its polygon.
	const limit = 4 * tol + 1;

	const wild = fillCurves(c).some(k => {
		for (let i = 1; i < 16; i++) {
			const q = pointAt(k, i / 16);

			if (q.x < x0 - limit
				|| q.x > x1 + limit
				|| q.y < y0 - limit
				|| q.y > y1 + limit) {
				return true;
			}

			let d = Infinity;

			for (let j = 0; j < poly.length && d > limit; j++) {
				d = Math.min(
					d,
					segDist(q, poly[ j ], poly[ (j + 1) % poly.length ])
				);
			}

			if (d > limit) {
				return true;
			}
		}

		return false;
	});

	return wild || !c.curves.length ? lines() : c;
}

function segDist(p: Vector, a: Vector, b: Vector): number {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const l2 = dx * dx + dy * dy;

	const t = l2 > 0
		? Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
		: 0;

	return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

function loopOfLines(pts: readonly Vector[]): CurveContour {
	const curves = pts.slice(1).map((b, i) => lineOf(pts[ i ], b));

	return {
		start: { ...pts[ 0 ] },
		curves: curves.length ? curves : [ lineOf(pts[ 0 ], pts[ 0 ]) ],
		closed: true
	};
}

function fitLoopCurves(
	poly: readonly Vector[],
	tol: number,
	smoothing: number,
	cornerAngle: number,
	w: number
): CurveContour {
	const n = poly.length;

	const turn = poly.map((_, i) => {
		const a0 = along(poly, i, -w);
		const a1 = along(poly, i, -w / 3);
		const b0 = along(poly, i, w / 3);
		const b1 = along(poly, i, w);
		const ux = a1.x - a0.x;
		const uy = a1.y - a0.y;
		const vx = b1.x - b0.x;
		const vy = b1.y - b0.y;

		return Math.abs(Math.atan2(
			ux * vy - uy * vx,
			ux * vx + uy * vy
		)) * (180 / Math.PI);
	});

	// Corners: local maxima of the turn above the angle, one per window.
	const corners: number[] = [];

	for (let i = 0; i < n; i++) {
		if (turn[ i ] < cornerAngle) {
			continue;
		}

		let isMax = true;

		for (const dir of [ 1, -1 ]) {
			for (let k = 1; k < n && isMax; k++) {
				const j = (i + dir * k + n * k) % n;

				if (Math.hypot(
					poly[ j ].x - poly[ i ].x,
					poly[ j ].y - poly[ i ].y
				) > w) {
					break;
				}

				if (turn[ j ] > turn[ i ]
					|| (turn[ j ] === turn[ i ] && j < i)) {
					isMax = false;
				}
			}
		}

		if (isMax) {
			corners.push(i);
		}
	}

	if (corners.length === 0) {
		// A smooth loop: start where it turns least, so the seam is in a calm
		// stretch.
		let s0 = 0;

		for (let i = 1; i < n; i++) {
			if (turn[ i ] < turn[ s0 ]) {
				s0 = i;
			}
		}

		return fitCurve(
			[ ...poly.slice(s0), ...poly.slice(0, s0) ],
			{ closed: true, tolerance: tol, smoothing, cornerAngle: 180 }
		);
	}

	// Runs between corners, with a least-squares line where a run is straight.
	const runs = corners.map((c, k) => {
		const end = corners[ (k + 1) % corners.length ];
		const pts: Vector[] = [];

		for (let i = c; ; i = (i + 1) % n) {
			pts.push(poly[ i ]);

			if (i === end && pts.length > 1) {
				break;
			}
		}

		// Leave out the points near the corners (where the raster rounds them).
		const a = pts[ 0 ];
		const b = pts[ pts.length - 1 ];

		const inner = pts.filter(p => Math.hypot(p.x - a.x, p.y - a.y) > w
			&& Math.hypot(p.x - b.x, p.y - b.y) > w);

		const use = inner.length >= 2 ? inner : pts;
		let mx = 0;
		let my = 0;

		for (const p of use) {
			mx += p.x;
			my += p.y;
		}

		mx /= use.length; my /= use.length;

		let sxx = 0;
		let syy = 0;
		let sxy = 0;

		for (const p of use) {
			sxx += (p.x - mx) ** 2;
			syy += (p.y - my) ** 2;
			sxy += (p.x - mx) * (p.y - my);
		}

		const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
		const dx = Math.cos(ang);
		const dy = Math.sin(ang);
		const off = (p: Vector) => Math.abs((p.x - mx) * dy - (p.y - my) * dx);

		const straight = use.every(p => off(p) <= tol)
			&& pts.every(p => off(p) <= w);

		return {
			pts,
			line: straight
				? { at: { x: mx, y: my }, dir: { x: dx, y: dy } }
				: null
		};
	});

	// Corner positions: where neighbouring straight runs meet, if that is near
	// the traced corner.
	const at = corners.map((c, k) => {
		const before = runs[ (k + runs.length - 1) % runs.length ].line;
		const after = runs[ k ].line;
		const p = poly[ c ];

		if (!before || !after) {
			return { ...p };
		}

		const den = before.dir.x * after.dir.y - before.dir.y * after.dir.x;

		if (Math.abs(den) < Math.sin((10 * Math.PI) / 180)) {
			return { ...p };
		}

		const t = ((after.at.x - before.at.x) * after.dir.y - (after.at.y - before.at.y) * after.dir.x) / den;

		const q = {
			x: before.at.x + before.dir.x * t,
			y: before.at.y + before.dir.y * t
		};

		return Math.hypot(q.x - p.x, q.y - p.y) <= 2 * w ? q : { ...p };
	});

	const curves: Curve[] = [];

	runs.forEach((run, k) => {
		const a = at[ k ];
		const b = at[ (k + 1) % at.length ];

		if (run.line || run.pts.length <= 2) {
			curves.push(lineOf(a, b));

			return;
		}

		const c = fitCurve(
			[ a, ...run.pts.slice(1, -1), b ],
			{ closed: false, tolerance: tol, smoothing, cornerAngle: 180 }
		);

		if (!c.curves.length) {
			curves.push(lineOf(a, b));

			return;
		}

		moveEnd(c.curves[ 0 ], "p0", a);
		moveEnd(c.curves[ c.curves.length - 1 ], "p3", b);
		curves.push(...c.curves);
	});

	for (let i = 1; i < curves.length; i++) {
		curves[ i ].p0 = curves[ i - 1 ].p3;
	}

	// A closing line is implicit.
	const last = curves[ curves.length - 1 ];

	if (last.line && curves.length > 1) {
		curves.pop();
	} else {
		last.p3 = curves[ 0 ].p0;
	}

	return {
		start: curves[ 0 ].p0,
		curves,
		closed: true
	};
}
