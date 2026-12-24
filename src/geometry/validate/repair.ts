/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { lineCurve } from "../convert/make.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { curveLength } from "../curve/length.js";
import type { PathInput, CurvePath, Curve, CurveContour } from "../types.js";
import {
	defaultTolerance,
	finite,
	curveFinite,
	validArc,
	isPoint
} from "./checks.js";
import type { ValidateOptions } from "./options.js";
import type { RepairResult, PathIssue } from "./types.js";
import { dist } from "../../math/vector.js";

/**
 * Fix what can be fixed without changing the shape beyond `tolerance`:
 *
 * - curves with non-finite points are removed and the gap they leave is
 *   bridged with a straight line;
 * - zero-length and tiny curves are removed, and the next curve starts
 *   where the previous one ends (moving it by at most `tolerance`);
 * - gaps up to `tolerance` are snapped shut, larger gaps bridged with a line;
 * - invalid arc data is dropped (the curve keeps its cubic form);
 * - empty contours are removed.
 *
 * Zero-area contours and crossings are left alone (they are valid SVG and
 * may be intended; use `Pathfinder.removeOverlaps` to resolve crossings).
 */
export function repairPath(
	input: PathInput,
	options: ValidateOptions = {}
): RepairResult {
	const path = toCurvePath(input);
	const tol = options.tolerance ?? defaultTolerance(path);
	const fixes: PathIssue[] = [];
	const out: CurvePath = [];

	path.forEach((c, ci) => {
		const curves: Curve[] = [];
		let start: Vector | null = finite(c.start) ? c.start : null;
		let prev: Vector | null = start;

		c.curves.forEach((s, i) => {
			if (!curveFinite(s)) {
				fixes.push({
					kind: "non-finite",
					contour: ci,
					curve: i,
					fix: "removed"
				});

				return;
			}

			let curve: Curve = s;

			if (!validArc(curve)) {
				curve = {
					p0: s.p0,
					p1: s.p1,
					p2: s.p2,
					p3: s.p3,
					...(s.line ? { line: true } : {})
				};
				fixes.push({
					kind: "invalid-arc",
					contour: ci,
					curve: i,
					point: s.p0,
					fix: "dropped-arc"
				});
			}

			if (isPoint(curve, 0) || curveLength(curve) <= tol) {
				fixes.push({
					kind: isPoint(curve, 0) ? "zero-length" : "tiny",
					contour: ci,
					curve: i,
					point: curve.p0,
					fix: "removed"
				});

				// The next curve continues from where the drawing currently is.
				if (prev === null) {
					prev = start = curve.p0;
				}

				return;
			}

			if (prev === null) {
				prev = start = curve.p0;
			}

			const gap = dist(prev, curve.p0);

			if (gap > 0 && gap <= tol) {
				curve = {
					...curve,
					p0: prev
				};
				fixes.push({
					kind: "gap",
					contour: ci,
					curve: i,
					point: s.p0,
					fix: "snapped"
				});
			} else if (gap > tol) {
				curves.push(lineCurve(prev, curve.p0));
				fixes.push({
					kind: "gap",
					contour: ci,
					curve: i,
					point: s.p0,
					fix: "bridged"
				});
			}

			curves.push(curve);
			prev = curve.p3;
		});

		if (curves.length === 0 || start === null) {
			fixes.push({ kind: "empty-contour", contour: ci, fix: "removed" });

			return;
		}

		const contour: CurveContour = {
			start: { ...start },
			curves,
			closed: c.closed
		};

		// A closing point within tolerance of the start is made exact.
		const last = curves[ curves.length - 1 ];

		if (c.closed
			&& last.p3 !== contour.start
			&& dist(last.p3, contour.start) <= tol) {
			curves[ curves.length - 1 ] = {
				...last,
				p3: curves[ 0 ].p0
			};
		}

		contour.start = curves[ 0 ].p0;
		out.push(contour);
	});

	return {
		path: out,
		fixes
	};
}
