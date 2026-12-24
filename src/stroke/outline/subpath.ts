/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Subpath } from "../../geometry/types.js";
import { extent, isPoint } from "../../math/bezier/measure.js";
import { at } from "../../math/bezier/evaluate.js";

import type { Cubic } from "../../math/bezier/types.js";
import type { Vector } from "../../types.js";
import type { StrokeParams, OutContour } from "../types.js";
import { signedArea } from "./area.js";
import { dot_, cap } from "./cap.js";
import { reversed, Chain } from "./chain.js";
import type { Piece } from "./types.js";
import { analyze } from "./offset.js";
import { side } from "./side.js";
import { dist } from "../../math/vector.js";

/**
 * Outline all subpaths. Returns closed contours oriented so that the stroke
 * body always lies on the right-hand side of the direction of travel (with
 * the left normal `(-y, x)`); stand-alone pieces therefore have negative
 * signed area, and holes of closed strokes positive.
 *
 * @internal
 */
export function strokeSubpaths(
	subpaths: Subpath[],
	params: StrokeParams
): OutContour[] {
	const out: OutContour[] = [];

	for (const sub of subpaths) {
		strokeSubpath(sub, params, out);
	}

	return out;
}

function strokeSubpath(sub: Subpath, P: StrokeParams, out: OutContour[]): void {
	const d = P.halfWidth;
	let scaleRef = 1;

	for (const s of sub.segments) {
		scaleRef = Math.max(scaleRef, extent(s));
	}

	const eps = Math.max(scaleRef * 1e-12, P.tolerance * 1e-6);

	const pieces: Piece[] = [];

	for (const seg of sub.segments) {
		if (isPoint(seg, eps)) {
			continue;
		}

		pieces.push(...analyze(seg, d, eps));
	}

	// Zero-length subpath: dot / square cap.
	if (pieces.length === 0) {
		if (sub.drawn) {
			dot_(sub.start, sub.direction ?? { x: 1, y: 0 }, P, out);
		}

		return;
	}

	const closed = sub.closed
		&& dist(
			pieces[ 0 ].seg.p0,
			pieces[ pieces.length - 1 ].seg.p3
		) <= Math.max(eps, 1e-9 * scaleRef);

	const patches: OutContour[] = [];

	const left = side(pieces, +d, closed, P, eps, patches);
	const right = side(pieces, -d, closed, P, eps, patches);

	if (closed) {
		out.push(close(left.start, left.segments, eps));

		const rs = reversed(right.segments);

		out.push(close(rs.length ? rs[ 0 ].p0 : right.start, rs, eps));
	} else {
		const first = pieces[ 0 ];
		const last = pieces[ pieces.length - 1 ];
		const chain = new Chain(left.start, eps);

		chain.curves(left.segments);
		cap(chain, at(last.seg, last.b), last.tOut, right.end, P, false);
		chain.curves(reversed(right.segments));
		cap(chain, at(first.seg, first.a), first.tIn, left.start, P, true);
		out.push(close(chain.start, chain.segments, eps));
	}

	for (const p of patches) {
		out.push(orient(p));
	}
}

/** Close a contour (ensure it ends at its start). */
function close(start: Vector, segs: Cubic[], eps: number): OutContour {
	const chain = new Chain(start, eps);

	chain.curves(segs);
	chain.lineTo(start);

	return {
		start,
		segments: chain.segments
	};
}

/** Flip a contour so its signed area is negative (stroke-body orientation). */
export function orient(c: OutContour): OutContour {
	if (signedArea(c.start, c.segments) <= 0) {
		return c;
	}

	const rs = reversed(c.segments);

	return {
		start: rs.length ? rs[ 0 ].p0 : c.start,
		segments: rs
	};
}
