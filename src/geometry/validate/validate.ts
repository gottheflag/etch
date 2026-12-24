/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { pointAt } from "../curve/evaluate.js";
import { curveLength } from "../curve/length.js";
import { intersections } from "../intersect/path.js";
import type { CurveContour, PathInput } from "../types.js";
import {
	defaultTolerance,
	curveFinite,
	finite,
	validArc,
	isPoint
} from "./checks.js";
import type { ValidateOptions } from "./options.js";
import type { PathIssue } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * Whether every point of the contour lies within `tol` of one straight line (it
 * encloses nothing).
 */
function collinear(c: CurveContour, tol: number): boolean {
	const pts: Vector[] = [ c.start ];

	for (const s of c.curves) {
		pts.push(
			s.p0,
			s.p3,
			pointAt(s, 0.25),
			pointAt(s, 0.5),
			pointAt(s, 0.75)
		);
	}

	let a = pts[ 0 ];
	let b = pts[ 0 ];
	let far = 0;

	for (const p of pts) {
		const d = dist(a, p);

		if (d > far) {
			far = d;
			b = p;
		}
	}

	const l = dist(a, b);

	if (l === 0) {
		return true;
	}

	return pts.every(p => Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / l <= tol);
}

/**
 * Problems in a path: non-finite points, zero-length and tiny curves, gaps
 * between curves, invalid arc data, empty and zero-area contours, and
 * crossings. An empty list means the path is clean.
 */
export function validatePath(
	input: PathInput,
	options: ValidateOptions = {}
): PathIssue[] {
	const path = toCurvePath(input);
	const tol = options.tolerance ?? defaultTolerance(path);
	const issues: PathIssue[] = [];

	path.forEach((c, ci) => {
		if (c.curves.length === 0) {
			issues.push({ kind: "empty-contour", contour: ci, point: c.start });

			return;
		}

		let prev: Vector = c.start;

		c.curves.forEach((s, i) => {
			if (!curveFinite(s)) {
				issues.push({ kind: "non-finite", contour: ci, curve: i });
				prev = s.p3;

				return;
			}

			if (finite(prev) && dist(prev, s.p0) > 0) {
				issues.push({
					kind: "gap",
					contour: ci,
					curve: i,
					point: s.p0
				});
			}

			if (!validArc(s)) {
				issues.push({
					kind: "invalid-arc",
					contour: ci,
					curve: i,
					point: s.p0
				});
			}

			if (isPoint(s, 0)) {
				issues.push({
					kind: "zero-length",
					contour: ci,
					curve: i,
					point: s.p0
				});
			} else if (curveLength(s) <= tol) {
				issues.push({
					kind: "tiny",
					contour: ci,
					curve: i,
					point: s.p0
				});
			}

			prev = s.p3;
		});

		if (c.closed && c.curves.every(curveFinite) && collinear(c, tol)) {
			issues.push({ kind: "zero-area", contour: ci, point: c.start });
		}
	});

	if (options.intersections !== false
		&& path.every(c => c.curves.every(curveFinite))) {
		for (const h of intersections(path, null, { tolerance: tol })) {
			if (h.kind === "crossing") {
				issues.push({
					kind: "self-intersection",
					contour: h.a.contour,
					curve: h.a.curve,
					point: h.point
				});
			}
		}
	}

	return issues;
}
