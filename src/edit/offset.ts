/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Offset Path as an exact Minkowski construction: the shape grows by the
 * union with a band around its outline (or shrinks by subtracting it). The
 * band is built from one piece per curve plus one per corner:
 *
 * - lines → rectangles, circular arcs → annular sectors (exact);
 * - corners → round sectors (exact arcs), miter quadrilaterals or bevel
 *   triangles, on the outer side of the turn;
 * - other curves → their stroke outline (within `tolerance`).
 *
 * Pathfinder then resolves every overlap, so sharp curvature, self-overlap
 * and changes of topology (an inset splitting a shape in two, parts
 * vanishing, holes closing) come out right without special cases.
 */

import type { Vector } from "../types.js";
import type {
	Curve,
	CurveContour,
	CurvePath,
	PathInput
} from "../geometry/types.js";
import { lineCurve } from "../geometry/convert/make.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { tangentAt } from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import { arcCurves } from "../geometry/arc/curves.js";
import { outlineStroke } from "../stroke/stroke.js";
import type { LineJoin } from "../stroke/types.js";
import {
	removeOverlaps,
	subtract,
	unite
} from "../pathfinder/operations/shape-modes.js";
import type { OffsetOptions } from "./options.js";
import { addScaled } from "../math/vector.js";

const leftNormal = (t: Vector): Vector => ({ x: -t.y, y: t.x });

function polygon(points: Vector[]): CurveContour {
	const curves = points.map((p, i) => lineCurve(
		p,
		points[ (i + 1) % points.length ]
	));

	return {
		start: { ...points[ 0 ] },
		curves,
		closed: true
	};
}

/**
 * Exact band piece of a circular arc curve: an annular sector (or a disc
 * sector).
 */
function arcBand(c: Curve, d: number): CurveContour | null {
	const a = c.arc!;

	if (Math.abs(a.rx - a.ry) > 1e-12 * Math.max(a.rx, a.ry)) {
		return null;
	} // ellipse: not exact

	const r = a.rx;
	const outer = r + d;
	const inner = r - d;
	const outerArc = arcCurves({ ...a, rx: outer, ry: outer });
	const curves: Curve[] = [ ...outerArc ];
	const end = outerArc[ outerArc.length - 1 ].p3;

	if (inner > 1e-12 * r) {
		const innerArc = arcCurves({
			...a,
			rx: inner,
			ry: inner,
			start: a.start + a.sweep,
			sweep: -a.sweep
		});

		curves.push(
			lineCurve(end, innerArc[ 0 ].p0),
			...innerArc,
			lineCurve(innerArc[ innerArc.length - 1 ].p3, outerArc[ 0 ].p0)
		);
	} else {
		curves.push(
			lineCurve(end, a.center),
			lineCurve(a.center, outerArc[ 0 ].p0)
		);
	}

	for (let i = 1; i < curves.length; i++) {
		curves[ i ] = {
			...curves[ i ],
			p0: curves[ i - 1 ].p3
		};
	}

	curves[ curves.length - 1 ] = {
		...curves[ curves.length - 1 ],
		p3: curves[ 0 ].p0
	};

	return {
		start: curves[ 0 ].p0,
		curves,
		closed: true
	};
}

/** Band pieces for one closed contour. */
function bandPieces(
	c: CurveContour,
	d: number,
	join: LineJoin,
	miterLimit: number,
	tolerance: number
): CurvePath {
	const curves = fillCurves(c).filter(s => !(s.p0.x === s.p3.x
		&& s.p0.y === s.p3.y
		&& s.line));

	const out: CurvePath = [];

	for (const s of curves) {
		if (s.line) {
			const n = leftNormal(tangentAt(s, 0));

			out.push(polygon([
				addScaled(s.p0, n, -d),
				addScaled(s.p3, n, -d),
				addScaled(s.p3, n, d),
				addScaled(s.p0, n, d)
			]));
			continue;
		}

		const sector = s.arc ? arcBand(s, d) : null;

		if (sector) {
			out.push(sector);
			continue;
		}

		// Any other curve: its stroke outline (butt ends; corners are added
		// below).
		const ring = outlineStroke(
			[ { start: s.p0, curves: [ s ], closed: false } ],
			{
				width: 2 * d,
				cap: "butt",
				join: "miter",
				tolerance,
				precision: 12
			}
		);

		out.push(...toCurvePath(ring.segments));
	}

	// Corners: fill the outer side of every turn.
	const n = curves.length;

	for (let i = 0; i < n; i++) {
		const before = curves[ (i + n - 1) % n ];
		const after = curves[ i ];
		const tin = tangentAt(before, 1);
		const tout = tangentAt(after, 0);
		const cross = tin.x * tout.y - tin.y * tout.x;
		const dot = tin.x * tout.x + tin.y * tout.y;

		if (Math.abs(cross) <= 1e-12 && dot > 0) {
			continue;
		} // smooth joint

		const v = after.p0;
		// The outer side of a left turn is on the right.
		const side = cross > 0 ? -1 : 1;
		const nin = leftNormal(tin);
		const nout = leftNormal(tout);
		const A = addScaled(v, nin, side * d);
		const B = addScaled(v, nout, side * d);

		if (join === "round" || (dot <= -1 + 1e-12)) {
			const a0 = Math.atan2(A.y - v.y, A.x - v.x);

			const sweep = Math.atan2(
				(A.x - v.x) * (B.y - v.y) - (A.y - v.y) * (B.x - v.x),
				(A.x - v.x) * (B.x - v.x) + (A.y - v.y) * (B.y - v.y)
			);

			const arc = arcCurves({
				center: v,
				rx: d,
				ry: d,
				rotation: 0,
				start: a0,
				sweep: Math.abs(sweep) < 1e-15 ? side * Math.PI : sweep
			});

			arc[ 0 ] = {
				...arc[ 0 ],
				p0: A
			};
			arc[ arc.length - 1 ] = {
				...arc[ arc.length - 1 ],
				p3: B
			};

			for (let k = 1; k < arc.length; k++) {
				arc[ k ] = {
					...arc[ k ],
					p0: arc[ k - 1 ].p3
				};
			}

			const curvesOf = [ lineCurve(v, A), ...arc, lineCurve(B, v) ];

			out.push({ start: { ...v }, curves: curvesOf, closed: true });
			continue;
		}

		const sum = {
			x: nin.x + nout.x,
			y: nin.y + nout.y
		};

		const ratio = 2 / Math.hypot(sum.x, sum.y); // 1 / cos(θ/2)

		if (join === "miter" && ratio <= miterLimit) {
			const M = addScaled(
				v,
				sum,
				(side * d) / (1 + nin.x * nout.x + nin.y * nout.y)
			);

			out.push(polygon([ v, A, M, B ]));
		} else {
			out.push(polygon([ v, A, B ]));
		}
	}

	return out;
}

/**
 * Grow (`distance > 0`) or shrink (`distance < 0`) a filled shape by a
 * fixed distance (Illustrator **Offset Path**). Exact for lines and
 * circular arcs (round corners are true arcs, a circle grows into a
 * circle), within `tolerance` for other curves; the result is clean (no
 * overlaps) and follows changes of topology.
 */
export function offsetPath(
	input: PathInput,
	distance: number,
	options: OffsetOptions = {}
): CurvePath {
	const region = removeOverlaps(
		closeAll(input),
		{ fillRule: options.fillRule }
	);

	if (distance === 0 || region.length === 0) {
		return region;
	}

	const d = Math.abs(distance);
	const join = options.join ?? "miter";
	const miterLimit = options.miterLimit ?? 4;
	const tolerance = options.tolerance ?? d / 200;

	const band: CurvePath[] = region.map(c => bandPieces(
		c,
		d,
		join,
		miterLimit,
		tolerance
	)).flat().map(c => [ c ]);

	return distance > 0 ? unite([ region, ...band ]) : subtract(region, band);
}

function closeAll(input: PathInput): CurvePath {
	return toCurvePath(input).map(c => ({ ...c, closed: true }));
}
