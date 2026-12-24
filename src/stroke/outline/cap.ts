/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcCubics } from "../../math/bezier/arc.js";
import { lineCubic } from "../../math/bezier/make.js";

import type { Vector } from "../../types.js";
import { orient } from "./subpath.js";
import type { StrokeParams, OutContour } from "../types.js";
import type { Chain } from "./chain.js";
import { roundTo } from "./join.js";
import { add, perp, scale, unit } from "../../math/vector.js";

/**
 * Cap from the current point (an offset of `p`) to `to` (the opposite offset).
 * `atStart` caps face backwards along `t`.
 */
export function cap(
	chain: Chain,
	p: Vector,
	t: Vector,
	to: Vector,
	P: StrokeParams,
	atStart: boolean
): void {
	const d = P.halfWidth;
	const dir = atStart ? scale(t, -1) : t;

	switch (P.cap) {
		case "round":
			roundTo(chain, p, d, chain.current, to, dir, P.tolerance);

			return;
		case "square":
			chain.lineTo(add(chain.current, scale(dir, d)));
			chain.lineTo(add(to, scale(dir, d)));
			chain.lineTo(to);

			return;
		default:
			chain.lineTo(to);
	}
}

/** Caps of a zero-length subpath: a circle (round) or a square (square). */
export function dot_(
	p: Vector,
	direction: Vector,
	P: StrokeParams,
	out: OutContour[]
): void {
	const d = P.halfWidth;

	if (P.cap === "butt") {
		return;
	}

	const t = unit(direction);
	const n = perp(t);

	if (P.cap === "square") {
		const a = add(add(p, scale(t, -d)), scale(n, d));
		const b = add(add(p, scale(t, d)), scale(n, d));
		const c = add(add(p, scale(t, d)), scale(n, -d));
		const e = add(add(p, scale(t, -d)), scale(n, -d));

		out.push(orient({
			start: a,
			segments: [
				lineCubic(a, b),
				lineCubic(b, c),
				lineCubic(c, e),
				lineCubic(e, a)
			]
		}));

		return;
	}

	const arcs = arcCubics(p, d, 0, 2 * Math.PI, P.tolerance);

	arcs[ arcs.length - 1 ] = {
		...arcs[ arcs.length - 1 ],
		p3: arcs[ 0 ].p0
	};
	out.push(orient({ start: arcs[ 0 ].p0, segments: arcs }));
}
