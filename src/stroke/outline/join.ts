/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcCubics } from "../../math/bezier/arc.js";
import { hullLength } from "../../math/bezier/measure.js";
import { segment } from "../../math/bezier/split.js";
import { at } from "../../math/bezier/evaluate.js";
import { lineCubic } from "../../math/bezier/make.js";

import type { Vector } from "../../types.js";
import type { StrokeParams, OutContour } from "../types.js";
import { signedArea } from "./area.js";
import type { Chain } from "./chain.js";
import type { Piece } from "./types.js";
import { add, cross, dist, dot, perp, scale, sub } from "../../math/vector.js";

/** Join two consecutive pieces on one side. */
export function join(
	chain: Chain,
	prev: Piece,
	next: Piece,
	h: number,
	P: StrokeParams,
	eps: number,
	patches: OutContour[]
): void {
	const V = at(prev.seg, prev.b);
	const t0 = prev.tOut;
	const t1 = next.tIn;
	const turn = cross(t0, t1);
	const cosA = Math.max(-1, Math.min(1, dot(t0, t1)));
	const xEnd = add(V, scale(perp(t0), h));
	const xStart = add(V, scale(perp(t1), h));

	// Tangent-continuous: nothing to join.
	if (cosA > 1 - 1e-12 && Math.abs(turn) < 1e-6) {
		chain.lineTo(xStart);

		return;
	}

	// A tangent discontinuity inside one segment is a cusp (the derivative
	// vanishes and the direction reverses). Every point within `d` of the cusp
	// point belongs to the stroke, so it is always rounded, whatever the join.
	if (prev.seg === next.seg) {
		roundTo(chain, V, Math.abs(h), xEnd, xStart, t0, P.tolerance);

		return;
	}

	// Turning left (turn > 0) makes the left side (h > 0) the inner side.
	const isInner = Math.abs(turn) > 1e-12 ? (turn > 0) === (h > 0) : false;

	if (isInner) {
		chain.lineTo(V);
		chain.lineTo(xStart);
		innerJoinPatch(prev, next, V, xEnd, xStart, Math.abs(h), patches);

		return;
	}

	const d = Math.abs(h);

	switch (P.join) {
		case "round": {
			roundTo(chain, V, d, xEnd, xStart, t0, P.tolerance);

			return;
		}
		case "miter": {
			// Interior angle θ between the segments: miter ratio = 1 / sin(θ /
			// 2).
			const theta = Math.PI - Math.acos(cosA);
			const ratio = 1 / Math.sin(theta / 2);

			if (Number.isFinite(ratio) && ratio <= P.miterLimit) {
				// Intersection of the two offset tangent lines.
				const denom = cross(t0, t1);

				if (Math.abs(denom) > 1e-12) {
					const s = cross(sub(xStart, xEnd), t1) / denom;

					chain.lineTo(add(xEnd, scale(t0, s)));
				}
			}

			chain.lineTo(xStart);

			return;
		}
		case "miter-clip": {
			// SVG 2: the miter, clipped by a line perpendicular to the bisector
			// at miterLimit · d from the vertex.
			const denom = cross(t0, t1);

			if (Math.abs(denom) <= 1e-12) {
				chain.lineTo(xStart);

				return;
			}

			const s = cross(sub(xStart, xEnd), t1) / denom;
			const tip = add(xEnd, scale(t0, s));
			const reach = dist(tip, V);
			const limit = P.miterLimit * d;

			if (reach > limit) {
				const b = scale(sub(tip, V), 1 / reach);

				const along = (from: Vector, dir: Vector) => {
					const k = dot(dir, b);

					return Math.abs(k) > 1e-12
						? (limit - dot(sub(from, V), b)) / k
						: 0;
				};

				const u1 = along(xEnd, t0);
				const u2 = along(xStart, scale(t1, -1));

				if (u1 > 0 && u2 > 0) {
					chain.lineTo(add(xEnd, scale(t0, u1)));
					chain.lineTo(add(xStart, scale(t1, -u2)));
				}
			} else {
				chain.lineTo(tip);
			}

			chain.lineTo(xStart);

			return;
		}
		default:
			chain.lineTo(xStart);
	}
}

/**
 * The inner pivot of a join covers the triangle (vertex, end offset, start
 * offset) with reversed orientation. That is harmless when both adjacent
 * pieces are long enough to cover the triangle with their own bodies; when
 * they are not, add the triangle twice with the body orientation so the
 * nonzero winding stays positive.
 */
function innerJoinPatch(
	prev: Piece,
	next: Piece,
	V: Vector,
	e1: Vector,
	e2: Vector,
	d: number,
	patches: OutContour[]
): void {
	const sinT = Math.abs(cross(prev.tOut, next.tIn));
	const reach = dot(prev.tOut, next.tIn) < 0 ? d : d * sinT;

	const prevLen = Math.min(
		dist(at(prev.seg, prev.a), V),
		hullLength(segment(prev.seg, prev.a, prev.b))
	);

	const nextLen = Math.min(
		dist(at(next.seg, next.b), V),
		hullLength(segment(next.seg, next.a, next.b))
	);

	const straightPrev = prev.seg.line || prev.reversed === 0;
	const straightNext = next.seg.line || next.reversed === 0;

	if (reach * 1.05 <= prevLen
		&& reach * 1.05 <= nextLen
		&& straightPrev
		&& straightNext) {
		return;
	}

	const tri: OutContour = {
		start: V,
		segments: [ lineCubic(V, e1), lineCubic(e1, e2), lineCubic(e2, V) ]
	};

	if (Math.abs(signedArea(tri.start, tri.segments)) <= 1e-18) {
		return;
	}

	patches.push(tri, tri);
}

/**
 * Circular arc of radius `r` around `c` from `from` to `to`, bulging towards
 * the side of `forward` when the sweep is ±180°.
 */
export function roundTo(
	chain: Chain,
	c: Vector,
	r: number,
	from: Vector,
	to: Vector,
	forward: Vector,
	tol: number
): void {
	const a0 = Math.atan2(from.y - c.y, from.x - c.x);
	const a1 = Math.atan2(to.y - c.y, to.x - c.x);
	let sweep = a1 - a0;

	while (sweep > Math.PI) {
		sweep -= 2 * Math.PI;
	}

	while (sweep < -Math.PI) {
		sweep += 2 * Math.PI;
	}

	if (Math.abs(Math.abs(sweep) - Math.PI) < 1e-9) {
		// Ambiguous half turn: the arc midpoint must lie ahead (along
		// `forward`).
		const mid = {
			x: Math.cos(a0 + sweep / 2),
			y: Math.sin(a0 + sweep / 2)
		};

		if (dot(mid, forward) < 0) {
			sweep = -sweep;
		}
	}

	const arcs = arcCubics(c, r, a0, sweep, tol);

	if (arcs.length) {
		arcs[ arcs.length - 1 ] = {
			...arcs[ arcs.length - 1 ],
			p3: to
		};
		chain.curves(arcs);
	}

	chain.lineTo(to);
}
