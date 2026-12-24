/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../../geometry/convert/make.js";
import type { CurveContour, Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { smoothJoints } from "../smooth.js";
import { dedupe, fitRange } from "./least-squares.js";
import type { FitOptions } from "./options.js";
import { add, dot, len, mul, sub, unit } from "../../math/vector.js";

/** Distance from `p` to the segment `a`–`b`. */
function segmentDistance(p: Vector, a: Vector, b: Vector): number {
	const d = sub(b, a);
	const l2 = dot(d, d);
	const t = l2 > 0 ? Math.min(1, Math.max(0, dot(sub(p, a), d) / l2)) : 0;

	return len(sub(p, add(a, mul(d, t))));
}

/** Whether every point of `pts[from..to]` lies within `tol` of the chord. */
function straight(
	pts: readonly Vector[],
	from: number,
	to: number,
	tol: number
): boolean {
	const a = pts[ from ];
	const b = pts[ to ];

	for (let k = from + 1; k < to; k++) {
		if (segmentDistance(pts[ k ], a, b) > tol) {
			return false;
		}
	}

	return true;
}

/**
 * Best straight line through the points (total least squares): a point on
 * it and its unit direction, or `null` when the points are not within `tol`
 * of it.
 */
function lineFit(
	pts: readonly Vector[],
	tol: number
): { at: Vector; dir: Vector } | null {
	let cx = 0;
	let cy = 0;

	for (const p of pts) {
		cx += p.x;
		cy += p.y;
	}

	cx /= pts.length;
	cy /= pts.length;

	let sxx = 0;
	let sxy = 0;
	let syy = 0;

	for (const p of pts) {
		const dx = p.x - cx;
		const dy = p.y - cy;

		sxx += dx * dx;
		sxy += dx * dy;
		syy += dy * dy;
	}

	const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);

	const dir = {
		x: Math.cos(angle),
		y: Math.sin(angle)
	};

	for (const p of pts) {
		if (Math.abs((p.x - cx) * dir.y - (p.y - cy) * dir.x) > tol) {
			return null;
		}
	}

	return {
		at: { x: cx, y: cy },
		dir
	};
}

/**
 * How many samples from `i` in direction `dir` stay straight (within `tol`
 * of the chord from `i`), up to {@link REACH}: exponential then binary search.
 */
function straightReach(
	pts: readonly Vector[],
	i: number,
	dir: 1 | -1,
	tol: number
): number {
	const limit = Math.min(REACH, dir > 0 ? pts.length - 1 - i : i);

	const ok = (k: number) => dir > 0
		? straight(pts, i, i + k, tol)
		: straight(pts, i - k, i, tol);

	let good = Math.min(1, limit);
	let step = 2;

	while (step <= limit && ok(step)) {
		good = step;
		step *= 2;
	}

	let bad = Math.min(step, limit + 1);

	while (bad - good > 1) {
		const mid = (good + bad) >> 1;

		if (ok(mid)) {
			good = mid;
		} else {
			bad = mid;
		}
	}

	return good;
}

/**
 * Longest look-around used for corner detection, in samples (bounds the cost on
 * long strokes).
 */
const REACH = 64;

/**
 * Indices of corner samples. A sample is a corner when
 * - the direction turns by more than `cornerAngle` over a window of a few
 *   tolerances on each side (robust against jitter), or
 * - the points on both sides are straight (within `tol` of a chord) and the
 *   turn between the two straight sides is larger than any smooth curve
 *   staying within `tol` of those chords could produce (sparse polylines,
 *   multi-point straight cuts).
 */
function findCorners(
	pts: readonly Vector[],
	tol: number,
	cornerAngle: number
): number[] {
	const n = pts.length;

	if (cornerAngle >= 180 || n < 3) {
		return [];
	}

	const cos = Math.cos((cornerAngle * Math.PI) / 180);
	const s = [ 0 ];

	for (let i = 1; i < n; i++) {
		s.push(s[ i - 1 ] + len(sub(pts[ i ], pts[ i - 1 ])));
	}

	const window = 4 * tol;

	const candidates: { i: number; turn: number }[] = [];

	for (let i = 1; i < n - 1; i++) {
		let a = i - 1;
		let b = i + 1;

		while (a > 0 && s[ i ] - s[ a ] < window && i - a < REACH) {
			a--;
		}

		while (b < n - 1 && s[ b ] - s[ i ] < window && b - i < REACH) {
			b++;
		}

		const din = unit(sub(pts[ i ], pts[ a ]));
		const dout = unit(sub(pts[ b ], pts[ i ]));
		const c = dot(din, dout);

		if (c < cos) {
			candidates.push({
				i,
				turn: Math.acos(Math.max(-1, Math.min(1, c)))
			});
			continue;
		}

		// Straight sides on both ends of a visible turn (no turn, no corner:
		// skip the costly check).
		if (c > 0.9987) {
			continue;
		} // cos 3°

		const l = i - straightReach(pts, i, -1, tol);
		const r = i + straightReach(pts, i, 1, tol);
		const left = len(sub(pts[ i ], pts[ l ]));
		const right = len(sub(pts[ r ], pts[ i ]));
		const side = Math.min(left, right);

		if (side < window) {
			continue;
		}

		const turn = Math.acos(Math.max(
			-1,
			Math.min(
				1,
				dot(
					unit(sub(pts[ i ], pts[ l ])),
					unit(sub(pts[ r ], pts[ i ]))
				)
			)
		));

		// A smooth arc whose chords of length L stay within tol turns by at
		// most 8·tol/L between them.
		if (turn > Math.max(12 * tol / side, 0.05)) {
			candidates.push({ i, turn });
		}
	}

	// One corner per cluster: the sharpest turn within the window.
	const corners: number[] = [];

	for (const c of candidates) {
		const last = corners.length ? corners[ corners.length - 1 ] : -1;

		if (last >= 0 && s[ c.i ] - s[ last ] < window) {
			const prev = candidates.find(x => x.i === last)!;

			if (c.turn > prev.turn) {
				corners[ corners.length - 1 ] = c.i;
			}
		} else {
			corners.push(c.i);
		}
	}

	return corners;
}

/**
 * Taubin smoothing (alternating shrink/inflate Laplacian steps), so noise is
 * removed without the curve shrinking. The first and last points stay put.
 */
function filterNoise(pts: Vector[], strength: number): Vector[] {
	const steps = Math.round(Math.min(1, Math.max(0, strength)) * 24);
	let cur = pts;

	for (let k = 0; k < steps * 2; k++) {
		const f = k % 2 === 0 ? 0.5 : -0.53;
		const next = cur.slice();

		for (let i = 1; i < cur.length - 1; i++) {
			const m = mul(add(cur[ i - 1 ], cur[ i + 1 ]), 0.5);

			next[ i ] = add(cur[ i ], mul(sub(m, cur[ i ]), f));
		}

		cur = next;
	}

	return cur;
}

/**
 * Direction leaving `pts[0]`, averaged over a short distance to ignore jitter.
 */
function endTangent(pts: readonly Vector[], reach: number): Vector {
	let j = 1;

	while (j < pts.length - 1 && len(sub(pts[ j ], pts[ 0 ])) < reach) {
		j++;
	}

	return unit(sub(pts[ j ], pts[ 0 ]));
}

/**
 * Fit a smooth chain of cubic curves through sampled points (pencil tool,
 * freehand knife, tracing).
 *
 * - Sharp turns stay corners (see {@link FitOptions.cornerAngle}), and so do
 *   the vertices of straight runs, so a polyline stays a polyline.
 * - Runs whose points all lie within `tolerance` of a straight line become
 *   exact straight segments.
 * - `smoothing` filters jitter before fitting.
 *
 * @returns a contour; `closed` follows `options.closed`.
 */
export function fitCurve(
	points: readonly Vector[],
	options: FitOptions = {}
): CurveContour {
	const tolerance = options.tolerance ?? 1;
	const closed = options.closed ?? false;
	let pts = dedupe(points);

	if (closed && pts.length > 2) {
		const a = pts[ 0 ];
		const b = pts[ pts.length - 1 ];

		if (a.x !== b.x || a.y !== b.y) {
			pts.push({ ...a });
		}
	}

	if (pts.length < 2) {
		return {
			start: pts[ 0 ] ?? { x: 0, y: 0 },
			curves: [],
			closed
		};
	}

	let found = findCorners(pts, tolerance, options.cornerAngle ?? 60);

	if (closed && found.length) {
		// Start the loop at a real corner so the seam is not an extra kink.
		const first = found[ 0 ];

		pts = [ ...pts.slice(first, -1), ...pts.slice(0, first + 1) ];
		found = found.slice(1).map(i => i - first);
	}

	const corners = [ 0, ...found, pts.length - 1 ];
	// A closed loop with no corners: smooth across the seam.
	const smoothClose = closed && corners.length === 2;
	const reach = 4 * tolerance;
	const curves: Curve[] = [];

	for (let k = 0; k + 1 < corners.length; k++) {
		let run = pts.slice(corners[ k ], corners[ k + 1 ] + 1);

		if (run.length === 2 || straight(run, 0, run.length - 1, tolerance)) {
			curves.push(lineCurve(run[ 0 ], run[ run.length - 1 ]));
			continue;
		}

		if (options.smoothing) {
			if (!smoothClose) {
				run = filterNoise(run, options.smoothing);

				// A noisy straight run (pixel-quantized mouse samples, for
				// example) becomes one
				// segment on its best-fit line. Corner ends stay put; open ends
				// (whose samples
				// filtering cannot touch) are moved onto the line.
				const startFree = k === 0;
				const endFree = k + 2 === corners.length;

				const fit = lineFit(
					run.slice(startFree ? 1 : 0, endFree ? -1 : undefined),
					tolerance
				);

				const onLine = (p: Vector) => fit
					? add(fit.at, mul(fit.dir, dot(sub(p, fit.at), fit.dir)))
					: p;

				const a = startFree ? onLine(run[ 0 ]) : run[ 0 ];

				const b = endFree
					? onLine(run[ run.length - 1 ])
					: run[ run.length - 1 ];

				if (fit
					&& len(sub(a, run[ 0 ])) <= 2 * tolerance
					&& len(sub(b, run[ run.length - 1 ])) <= 2 * tolerance) {
					curves.push(lineCurve(a, b));
					continue;
				}
			}

			if (smoothClose) {
				// Filter across the seam: rotate the loop so the seam is in the
				// middle.
				const half = Math.floor((run.length - 1) / 2);

				const loop = [
					...run.slice(half, -1),
					...run.slice(0, half + 1)
				];

				const f = filterNoise(loop, options.smoothing);

				const back = [
					...f.slice(loop.length - half - 1),
					...f.slice(1, loop.length - half)
				];

				run = [ ...back, back[ 0 ] ];
			}
		}

		let t1 = endTangent(run, reach);
		let t2 = endTangent(run.slice().reverse(), reach);

		if (smoothClose) {
			const ahead = endTangent(run, reach);
			const behind = endTangent(run.slice().reverse(), reach);

			t1 = unit(sub(ahead, behind));
			t2 = mul(t1, -1);
		}

		fitRange(run, t1, t2, tolerance, curves, 0);
	}

	// Exact joints.
	for (let i = 1; i < curves.length; i++) {
		curves[ i ].p0 = curves[ i - 1 ].p3;
	}

	if (closed && curves.length) {
		curves[ curves.length - 1 ].p3 = curves[ 0 ].p0;
	}

	const contour: CurveContour = {
		start: curves[ 0 ].p0,
		curves,
		closed
	};

	if (options.continuity === "g2" && curves.length > 1) {
		// Corners stay corners: only joints the fit made smooth are adjusted.
		return smoothJoints(
			[ contour ],
			{ continuity: "g2", angle: 1, tolerance }
		)[ 0 ];
	}

	return contour;
}
