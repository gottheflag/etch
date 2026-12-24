/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { inflections, speedMinima, bisect } from "../../math/bezier/roots.js";
import { isPoint } from "../../math/bezier/measure.js";
import { segment } from "../../math/bezier/split.js";
import { tangent, d1, d2, curvature, at } from "../../math/bezier/evaluate.js";

import type { Cubic } from "../../math/bezier/types.js";
import type { Vector } from "../../types.js";
import type { ParametricCurve } from "../types.js";
import type { Piece } from "./types.js";
import { add, cross, len, perp, scale } from "../../math/vector.js";

/**
 * Split a segment into pieces with uniform offset behaviour for half-width `d`.
 */
export function analyze(seg: Cubic, d: number, eps: number): Piece[] {
	const tIn = tangent(seg, 0, "after");
	const tOut = tangent(seg, 1, "before");

	if (!tIn || !tOut) {
		return [];
	}

	if (seg.line) {
		return [ { seg, a: 0, b: 1, reversed: 0, tIn, tOut } ];
	}

	const cuts = new Set<number>([ ...inflections(seg), ...speedMinima(seg) ]);

	// Radius-of-curvature crossings: cross(B', B'') = ±|B'|³ / d.
	const probes = new Set<number>(cuts);
	const N = 64;

	for (let i = 0; i <= N; i++) {
		probes.add(i / N);
	}

	const ts = [ ...probes ].sort((x, y) => x - y);

	for (const sign of [ 1, -1 ]) {
		const h = (t: number) => {
			const a = d1(seg, t);
			const l = len(a);

			return cross(a, d2(seg, t)) - sign * l * l * l / d;
		};

		let prevT = ts[ 0 ];
		let prev = h(prevT);

		for (let i = 1; i < ts.length; i++) {
			const t = ts[ i ];
			const cur = h(t);

			if ((prev < 0) !== (cur < 0) && prev !== 0) {
				cuts.add(bisect(h, prevT, t));
			}

			prevT = t;
			prev = cur;
		}
	}

	const sorted = [ ...cuts ].filter(t => t > 1e-9
		&& t < 1 - 1e-9).sort((x, y) => x - y);

	const bounds = [ 0 ];

	for (const t of sorted) {
		if (t - bounds[ bounds.length - 1 ] > 1e-9) {
			bounds.push(t);
		}
	}

	if (1 - bounds[ bounds.length - 1 ] <= 1e-9) {
		bounds.pop();
	}

	bounds.push(1);

	const pieces: Piece[] = [];

	for (let i = 0; i < bounds.length - 1; i++) {
		const a = bounds[ i ];
		const b = bounds[ i + 1 ];

		if (isPoint(segment(seg, a, b), eps)) {
			continue;
		}

		const ti = tangent(seg, a, "after");
		const to = tangent(seg, b, "before");

		if (!ti || !to) {
			continue;
		}

		const k = curvature(seg, (a + b) / 2);
		const reversedSide: 0 | 1 | -1 = k * d > 1 ? 1 : k * d < -1 ? -1 : 0;

		pieces.push({ seg, a, b, reversed: reversedSide, tIn: ti, tOut: to });
	}

	return pieces;
}

/** One-sided tangent side for parameter `t` of the piece `[a, b]`. */
const sideAt = (t: number, b: number): "before" | "after" => (t >= b
	? "before"
	: "after");

/** Offset point at `t` on the piece ending at `b`. */
export function offsetAt(seg: Cubic, t: number, h: number, b: number): Vector {
	const p = at(seg, t);
	const tg = tangent(seg, t, sideAt(t, b));

	return tg ? add(p, scale(perp(tg), h)) : p;
}

/**
 * Offset curve of `seg` at signed distance `h` (left normal positive) on a
 * piece ending at `b`.
 */
export function offsetCurve(seg: Cubic, h: number, b: number): ParametricCurve {
	return {
		at: t => offsetAt(seg, t, h, b),
		d1(t) {
			const a = d1(seg, t);
			const k = curvature(seg, t);

			return scale(a, 1 - h * k);
		},
		tangent(t, side) {
			return tangent(seg, t, side);
		}
	};
}

/** Offset point of `seg` at `t`. */
export function offsetPoint(
	seg: Cubic,
	t: number,
	h: number,
	side: "before" | "after"
): Vector {
	const tg = tangent(seg, t, side)!;

	return add(at(seg, t), scale(perp(tg), h));
}

/** Centre of curvature of `seg` at `t` (piece ending at `b`). */
export function evolutePoint(seg: Cubic, t: number, b: number): Vector {
	const k = curvature(seg, t);
	const tg = tangent(seg, t, sideAt(t, b));

	if (!tg) {
		return at(seg, t);
	}

	const p = at(seg, t);

	if (k === 0 || !Number.isFinite(k)) {
		return p;
	}

	return add(p, scale(perp(tg), 1 / k));
}
