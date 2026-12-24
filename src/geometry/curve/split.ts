/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import {
	split,
	segment,
	reverse as reverseCubic
} from "../../math/bezier/split.js";
import { arcCurve } from "../arc/curves.js";
import { subArc, reverseArc } from "../arc/edit.js";
import type { Curve } from "../types.js";

/** Split a curve at `t` into two curves. */
export function splitCurve(c: Curve, t: number): [ Curve, Curve ] {
	if (c.arc && t > 0 && t < 1) {
		const a = arcCurve(subArc(c.arc, 0, t), c.p0);

		return [ a, arcCurve(subArc(c.arc, t, 1), a.p3, c.p3) ];
	}

	if (t <= 0) {
		return [
			{ p0: c.p0, p1: c.p0, p2: c.p0, p3: c.p0, line: c.line },
			{ ...c }
		];
	}

	if (t >= 1) {
		return [
			{ ...c },
			{ p0: c.p3, p1: c.p3, p2: c.p3, p3: c.p3, line: c.line }
		];
	}

	const [ a, b ] = split(c, t);

	return [ clean(a, c.line), clean(b, c.line) ];
}

/** The part of a curve between parameters `t0 < t1`. */
export function subCurve(c: Curve, t0: number, t1: number): Curve {
	if (c.arc) {
		const a = Math.max(0, t0);
		const b = Math.min(1, t1);

		return arcCurve(
			subArc(c.arc, a, b),
			a === 0 ? c.p0 : undefined,
			b === 1 ? c.p3 : undefined
		);
	}

	return clean(segment(c, Math.max(0, t0), Math.min(1, t1)), c.line);
}

function clean(c: Curve, line?: boolean): Curve {
	const out: Curve = {
		p0: c.p0,
		p1: c.p1,
		p2: c.p2,
		p3: c.p3
	};

	if (line) {
		out.line = true;
	}

	return out;
}

/** The curve traversed in the opposite direction. */
export function reverseCurve(c: Curve): Curve {
	if (c.arc) {
		return arcCurve(reverseArc(c.arc), c.p3, c.p0);
	}

	return clean(reverseCubic(c), c.line);
}
