/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Hand-drawn strokes to clean geometry: each stroke (pointer samples) is
 * recognized as a straight line, a circle or ellipse, a rectangle or a
 * polygon when every sample is within the tolerance of it, and otherwise
 * fitted with smooth curves. Nearly closed strokes are closed, and angles
 * near a multiple of `snapAngle` are snapped.
 */

import type { Vector } from "../types.js";
import { fitCurve } from "../edit/fit/curve.js";
import { primitivePath } from "./primitives/path.js";
import { fitPolygon } from "./primitives/polygon.js";
import { fitRect } from "./primitives/rect.js";
import { fitEllipse } from "./primitives/ellipse.js";
import { polygonArea } from "./polygon.js";
import type { SketchOptions } from "./options.js";
import type { CleanStroke } from "./types.js";
import { dist } from "../math/vector.js";

function snap(angle: number, step: number, tol: number): number {
	if (!(step > 0)) {
		return angle;
	}

	const s = (step * Math.PI) / 180;
	const k = Math.round(angle / s) * s;

	return Math.abs(angle - k) <= (tol * Math.PI) / 180 ? k : angle;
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

/**
 * Clean up hand-drawn strokes.
 *
 * @example
 * ```ts
 * const [ shape ] = cleanSketch([ pointerSamples ]);
 * shape.kind; // "ellipse"
 * ```
 */
export function cleanSketch(
	strokes: readonly (readonly Vector[])[],
	options: SketchOptions = {}
): CleanStroke[] {
	return strokes.map(raw => cleanStroke(
		raw,
		options
	)).filter((s): s is CleanStroke => s !== null);
}

function cleanStroke(
	raw: readonly Vector[],
	options: SketchOptions
): CleanStroke | null {
	const pts = raw.filter((p, i) => Number.isFinite(p.x)
		&& Number.isFinite(p.y)
		&& (i === 0 || p.x !== raw[ i - 1 ].x || p.y !== raw[ i - 1 ].y));

	if (pts.length < 2) {
		return null;
	}

	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	let length = 0;

	pts.forEach((p, i) => {
		x0 = Math.min(x0, p.x);
		y0 = Math.min(y0, p.y);
		x1 = Math.max(x1, p.x);
		y1 = Math.max(y1, p.y);

		if (i) {
			length += dist(p, pts[ i - 1 ]);
		}
	});

	const size = Math.max(x1 - x0, y1 - y0);
	const tol = options.tolerance ?? Math.max(2, size * 0.04);

	const closed = pts.length > 3
		&& dist(pts[ 0 ], pts[ pts.length - 1 ]) <= Math.max(
			tol,
			size * (options.closeGap ?? 0.12)
		)
		&& length > 1.5 * size;

	const step = options.snapAngle ?? 15;
	const snapTol = options.snapTolerance ?? 4;
	const recognize = options.recognize ?? true;
	const fitTol = Math.max(0.5, tol / 4);

	if (!closed) {
		const a = pts[ 0 ];
		const b = pts[ pts.length - 1 ];

		if (recognize && pts.every(p => segDist(p, a, b) <= tol)) {
			// A line: snap its angle about its midpoint.
			const m = {
				x: (a.x + b.x) / 2,
				y: (a.y + b.y) / 2
			};

			const l = dist(a, b) / 2;
			const ang = snap(Math.atan2(b.y - a.y, b.x - a.x), step, snapTol);

			const p = {
				x: m.x - Math.cos(ang) * l,
				y: m.y - Math.sin(ang) * l
			};

			const q = {
				x: m.x + Math.cos(ang) * l,
				y: m.y + Math.sin(ang) * l
			};

			return {
				kind: "line",
				closed: false,
				path: [
					{
						start: p,
						closed: false,
						curves: [
							{
								p0: p,
								p1: {
									x: p.x + (q.x - p.x) / 3,
									y: p.y + (q.y - p.y) / 3
								},
								p2: {
									x: p.x + (2 * (q.x - p.x)) / 3,
									y: p.y + (2 * (q.y - p.y)) / 3
								},
								p3: q,
								line: true
							}
						]
					}
				]
			};
		}

		return {
			kind: "curve",
			closed: false,
			path: [ fitCurve(pts, { tolerance: fitTol, smoothing: 0.6 }) ]
		};
	}

	const loop = pts.slice();
	const positive = polygonArea(loop) >= 0;

	if (recognize) {
		const ellipse = fitEllipse(loop, tol);

		if (ellipse) {
			if (ellipse.rx !== ellipse.ry) {
				ellipse.rotation = snap(ellipse.rotation, step, snapTol);
			}

			return {
				kind: "ellipse",
				closed: true,
				primitive: ellipse,
				path: primitivePath(ellipse, positive)
			};
		}

		const rect = fitRect(loop, tol);

		if (rect) {
			rect.rotation = snap(rect.rotation, step, snapTol);

			return {
				kind: "rect",
				closed: true,
				primitive: rect,
				path: primitivePath(rect, positive)
			};
		}

		const poly = fitPolygon(loop, tol, options.maxSides ?? 8);

		if (poly) {
			return {
				kind: "polygon",
				closed: true,
				primitive: poly,
				path: primitivePath(poly, positive)
			};
		}
	}

	return {
		kind: "curve",
		closed: true,
		path: [
			fitCurve(loop, { closed: true, tolerance: fitTol, smoothing: 0.6 })
		]
	};
}
