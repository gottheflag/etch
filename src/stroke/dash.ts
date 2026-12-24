/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Subpath } from "../geometry/types.js";
import { arcLength, paramAtLength } from "../math/bezier/length.js";
import { segment } from "../math/bezier/split.js";
import { at, tangent } from "../math/bezier/evaluate.js";
import type { Cubic } from "../math/bezier/types.js";

/**
 * Normalize a dash pattern the way SVG does: odd-length lists are repeated,
 * and invalid patterns (negative or non-finite values, or a zero total)
 * disable dashing.
 *
 * @internal
 * @returns The usable pattern, or `null` for a solid stroke.
 */
export function normalizeDashes(
	pattern: readonly number[] | undefined
): number[] | null {
	if (!pattern || pattern.length === 0) {
		return null;
	}

	if (pattern.some(n => !Number.isFinite(n) || n < 0)) {
		return null;
	}

	const even = pattern.length % 2 === 1
		? [ ...pattern, ...pattern ]
		: [ ...pattern ];

	const total = even.reduce((a, b) => a + b, 0);

	return total > 0 ? even : null;
}

/**
 * Split subpaths into dashes. Each dash becomes an open subpath; zero-length
 * dashes become single points that remember the path direction (so square
 * and round caps still draw). Dashing restarts at every subpath.
 *
 * @internal
 */
export function applyDashes(
	subpaths: Subpath[],
	pattern: number[],
	offset: number
): Subpath[] {
	const period = pattern.reduce((a, b) => a + b, 0);
	const out: Subpath[] = [];

	for (const sub of subpaths) {
		const segs = sub.segments;
		const lengths = segs.map(s => arcLength(s));
		const total = lengths.reduce((a, b) => a + b, 0);

		if (total <= 0) {
			continue;
		}

		// Position within the pattern at distance 0.
		let phase = ((offset % period) + period) % period;
		let index = 0;

		// A zero-length entry exactly at the current phase is a dot that still
		// draws.
		while (phase >= pattern[ index ]
			&& !(phase === 0 && pattern[ index ] === 0)) {
			phase -= pattern[ index ];
			index = (index + 1) % pattern.length;
		}

		// Walk the pattern along the subpath, emitting the "on" intervals.
		const intervals: [ number, number ][] = [];
		let pos = 0;
		let remaining = pattern[ index ] - phase;

		while (pos < total) {
			const end = Math.min(total, pos + remaining);

			if (index % 2 === 0) {
				intervals.push([ pos, end ]);
			}

			if (pos + remaining > total) {
				break;
			}

			pos += remaining;
			index = (index + 1) % pattern.length;
			remaining = pattern[ index ];

			// A zero-length "on" entry exactly at the end of the path still
			// draws.
			if (pos >= total && index % 2 === 0 && remaining === 0) {
				intervals.push([ total, total ]);
			}
		}

		// A closed path whose pattern is "on" across the start point:
		// the last and first dashes form one continuous dash.
		let merged = false;

		if (sub.closed && intervals.length > 1) {
			const firstI = intervals[ 0 ];
			const lastI = intervals[ intervals.length - 1 ];

			if (firstI[ 0 ] === 0
				&& lastI[ 1 ] === total
				&& firstI[ 1 ] > 0
				&& lastI[ 1 ] > lastI[ 0 ]) {
				merged = true;
			}
		}

		const pieces = intervals.map(([ a, b ]) => extract(
			segs,
			lengths,
			a,
			b
		));

		if (merged) {
			const head = pieces.shift()!;
			const tail = pieces.pop()!;

			pieces.push({
				...tail,
				segments: [ ...tail.segments, ...head.segments ]
			});
		}

		out.push(...pieces);
	}

	return out;
}

/** Extract the part of a subpath between arc lengths `a` and `b`. */
function extract(
	segs: Cubic[],
	lengths: number[],
	a: number,
	b: number
): Subpath {
	const result: Cubic[] = [];
	let base = 0;
	let startPoint = segs[ 0 ].p0;
	let direction = undefined as Subpath[ "direction" ];

	for (let i = 0; i < segs.length; i++) {
		const l = lengths[ i ];
		const s0 = base;
		const s1 = base + l;

		base = s1;

		if (l <= 0) {
			continue;
		}

		if (s1 < a || s0 > b) {
			continue;
		}

		const ta = a <= s0 ? 0 : paramAtLength(segs[ i ], a - s0, l);
		const tb = b >= s1 ? 1 : paramAtLength(segs[ i ], b - s0, l);

		if (result.length === 0) {
			startPoint = at(segs[ i ], ta);
			direction = tangent(segs[ i ], ta, ta >= 1 ? "before" : "after")
				?? undefined;
		}

		if (tb > ta) {
			result.push(segment(segs[ i ], ta, tb));
		}

		if (b <= s1) {
			break;
		}
	}

	return {
		segments: result,
		closed: false,
		start: startPoint,
		drawn: true,
		direction
	};
}
