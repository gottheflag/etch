/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { isFlat } from "../curve/flatness.js";
import { splitCurve } from "../curve/split.js";
import { fillCurves } from "../measure/fill-curves.js";
import type { PathInput, Curve, CurvePath } from "../types.js";
import type { Points } from "./types.js";
import { dist } from "../../math/vector.js";

/** A polyline per contour, within `tol` of the curves. */
export function polylines(
	input: PathInput,
	tol?: number
): Array<{ points: Vector[]; closed: boolean }> {
	const path = toCurvePath(input);
	const t = tol ?? defaultTolerance(path);

	return path.map(c => {
		const points: Vector[] = [ { ...c.start } ];

		const rec = (s: Curve, depth: number) => {
			if (s.line || depth > 18 || isFlat(s, t)) {
				points.push({ ...s.p3 });

				return;
			}

			const [ a, b ] = splitCurve(s, 0.5);

			rec(a, depth + 1);
			rec(b, depth + 1);
		};

		for (const s of c.closed ? fillCurves(c) : c.curves) {
			rec(s, 0);
		}

		if (c.closed
			&& points.length > 1
			&& dist(points[ 0 ], points[ points.length - 1 ]) === 0) {
			points.pop();
		}

		return {
			points,
			closed: c.closed
		};
	});
}

export function defaultTolerance(path: CurvePath): number {
	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;

	for (const c of path) {
		for (const s of c.curves) {
			for (const p of [ s.p0, s.p3 ]) {
				x0 = Math.min(x0, p.x);
				y0 = Math.min(y0, p.y);
				x1 = Math.max(x1, p.x);
				y1 = Math.max(y1, p.y);
			}
		}
	}

	return Math.max(x1 - x0, y1 - y0, 1e-9) * 1e-4;
}

const isPoints = (x: Points): x is readonly Vector[] => {
	if (!Array.isArray(x)) {
		return false;
	}

	const first = x[ 0 ] as unknown as Record<string, unknown> | undefined;

	return first === undefined
		|| (typeof first.x === "number"
			&& !("command" in first)
			&& !("curves" in first)
			&& !("points" in first));
};

export const pointsOf = (x: Points, tol?: number): Vector[] => (isPoints(x)
	? x.map(p => ({ x: p.x, y: p.y }))
	: polylines(x, tol).flatMap(c => c.points));

export const clamp = (v: number, a: number, b: number) => Math.min(
	b,
	Math.max(a, v)
);
