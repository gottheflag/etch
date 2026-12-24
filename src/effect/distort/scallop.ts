/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { orientation } from "../../geometry/measure/area.js";
import type { Curve, CurvePath, PathInput } from "../../geometry/types.js";
import { arcCurves } from "../../shape/curves.js";
import type { Vector } from "../../types.js";
import { curveLengths, sampleBetweenCorners } from "../sample.js";
import type { ScallopOptions } from "./options.js";
import type { Arc } from "./types.js";

const TAU = 2 * Math.PI;

/**
 * **Scallop**: replace the outline with a row of circular arcs between
 * evenly spaced points, like the edge of a badge or a cloud. Arcs are exact
 * (true circles), half circles by default; `depth` flattens them and
 * `direction` turns them inwards.
 *
 * @throws RangeError when `count` is not a positive integer, `width` is
 * not positive or `depth` is outside `(0, 1]`.
 */
export function scallop(
	input: PathInput,
	options: ScallopOptions = {}
): CurvePath {
	const { count, width, depth = 1, direction = "out" } = options;

	if (count !== undefined && (!Number.isInteger(count) || count < 1)) {
		throw new RangeError(`scallop: count must be a positive integer (got ${count})`);
	}

	if (width !== undefined && !(width > 0)) {
		throw new RangeError("scallop: width must be positive");
	}

	if (!(depth > 0 && depth <= 1)) {
		throw new RangeError("scallop: depth must be in (0, 1]");
	}

	const out: CurvePath = [];

	for (const contour of toCurvePath(input)) {
		const length = curveLengths(contour).reduce((a, b) => a + b, 0);

		if (!(length > 0)) {
			continue;
		}

		const per = count !== undefined ? length / count : width ?? length / 12;

		const points = sampleBetweenCorners(
			contour,
			l => l / per
		).map(s => s.point);

		// Outward is left of travel on screen for a clockwise contour.
		const turn = contour.closed && orientation(contour) < 0 ? -1 : 1;
		const side = (direction === "out" ? 1 : -1) * turn;
		const arcs: Arc[] = [];
		const last = contour.closed ? points.length : points.length - 1;

		for (let i = 0; i < last; i++) {
			const arc = scallopArc(
				points[ i ],
				points[ (i + 1) % points.length ],
				depth,
				side
			);

			if (arc) {
				arcs.push(arc);
			}
		}

		// Where neighbouring arcs cross (inward arcs at a sharp tip, outward
		// ones in a sharp notch), both stop at the crossing.
		const joints = contour.closed ? arcs.length : arcs.length - 1;

		for (let j = 0; j < joints; j++) {
			trimAtCrossing(arcs[ j ], arcs[ (j + 1) % arcs.length ]);
		}

		const curves = arcs.flatMap(arcCurvesOf);

		if (curves.length > 0) {
			out.push({
				start: curves[ 0 ].p0,
				closed: contour.closed,
				curves
			});
		}
	}

	return out;
}

const norm = (x: number) => ((x % TAU) + TAU) % TAU;

/** Circular arc from `a` to `b` bulging `depth` × half the chord to `side`. */
function scallopArc(
	a: Vector,
	b: Vector,
	depth: number,
	side: number
): Arc | null {
	const chord = Math.hypot(b.x - a.x, b.y - a.y);

	if (chord < 1e-12) {
		return null;
	}

	const d = {
		x: (b.x - a.x) / chord,
		y: (b.y - a.y) / chord
	};

	// Normal towards the bulge: left of travel on screen, times `side`.
	const m = {
		x: d.y * side,
		y: -d.x * side
	};

	const sag = (depth * chord) / 2;
	const r = (chord * chord / 4 + sag * sag) / (2 * sag);

	const mid = {
		x: (a.x + b.x) / 2,
		y: (a.y + b.y) / 2
	};

	const c = {
		x: mid.x - m.x * (r - sag),
		y: mid.y - m.y * (r - sag)
	};

	const a0 = Math.atan2(a.y - c.y, a.x - c.x);
	const a1 = Math.atan2(b.y - c.y, b.x - c.x);
	const bulge = Math.atan2(mid.y + m.y * sag - c.y, mid.x + m.x * sag - c.x);
	const forward = norm(a1 - a0);
	const sweep = norm(bulge - a0) < forward ? forward : forward - TAU;

	return {
		c,
		r,
		a0,
		sweep,
		start: a,
		end: b
	};
}

/** Where on `arc` (0–1) the point at angle `angle` lies, or -1 if not on it. */
function along(arc: Arc, angle: number): number {
	const f = arc.sweep > 0
		? norm(angle - arc.a0) / arc.sweep
		: norm(arc.a0 - angle) / -arc.sweep;

	return f > 1e-9 && f < 1 - 1e-9 ? f : -1;
}

/**
 * If arc `a` (ending where `b` starts) and arc `b` cross again, cut `a`'s
 * end and `b`'s start back to that crossing.
 */
function trimAtCrossing(a: Arc, b: Arc): void {
	// The second meeting point of two circles through a common point is its
	// mirror image across the line of centres.
	const p = a.end;
	const dx = b.c.x - a.c.x;
	const dy = b.c.y - a.c.y;
	const l2 = dx * dx + dy * dy;

	if (l2 < 1e-24) {
		return;
	}

	const t = ((p.x - a.c.x) * dx + (p.y - a.c.y) * dy) / l2;

	const foot = {
		x: a.c.x + dx * t,
		y: a.c.y + dy * t
	};

	const q = {
		x: 2 * foot.x - p.x,
		y: 2 * foot.y - p.y
	};

	if (Math.hypot(q.x - p.x, q.y - p.y) < 1e-9 * (a.r + b.r)) {
		return;
	}

	const qa = Math.atan2(q.y - a.c.y, q.x - a.c.x);
	const qb = Math.atan2(q.y - b.c.y, q.x - b.c.x);
	const fa = along(a, qa);
	const fb = along(b, qb);

	if (fa < 0 || fb < 0) {
		return;
	}

	a.sweep *= fa;
	a.end = q;

	b.a0 = qb;
	b.sweep *= 1 - fb;
	b.start = q;
}

/** An arc as exact cubic arc curves with exact end points. */
function arcCurvesOf(arc: Arc): Curve[] {
	if (Math.abs(arc.sweep) < 1e-12) {
		return [];
	}

	const curves = arcCurves(arc.c, arc.r, arc.r, arc.a0, arc.a0 + arc.sweep);

	curves[ 0 ] = {
		...curves[ 0 ],
		p0: arc.start
	};

	curves[ curves.length - 1 ] = {
		...curves[ curves.length - 1 ],
		p3: arc.end
	};

	return curves;
}
