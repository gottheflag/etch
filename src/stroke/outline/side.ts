/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { segment } from "../../math/bezier/split.js";
import { at } from "../../math/bezier/evaluate.js";

import type { Cubic } from "../../math/bezier/types.js";
import { fitCurve } from "../fit.js";
import { numericCurve } from "../numeric-curve.js";
import { join } from "./join.js";
import type { StrokeParams, OutContour } from "../types.js";
import { Chain, reversed } from "./chain.js";
import type { Piece, SideResult } from "./types.js";
import { offsetPoint, offsetCurve, evolutePoint, offsetAt } from "./offset.js";
import { add, perp, scale } from "../../math/vector.js";

/**
 * Build the offset chain for one side (`h = +d` left, `h = −d` right),
 * including joins. For closed subpaths the chain ends where it started.
 */
export function side(
	pieces: Piece[],
	h: number,
	closed: boolean,
	P: StrokeParams,
	eps: number,
	patches: OutContour[]
): SideResult {
	const sideSign = h > 0 ? 1 : -1;
	const first = pieces[ 0 ];
	const start = offsetPoint(first.seg, first.a, h, "after");
	const chain = new Chain(start, eps);

	for (let i = 0; i < pieces.length; i++) {
		const pc = pieces[ i ];

		appendPiece(chain, pc, h, sideSign, P, patches);

		const next = i + 1 < pieces.length
			? pieces[ i + 1 ]
			: closed ? pieces[ 0 ] : null;

		if (next) {
			join(chain, pc, next, h, P, eps, patches);
		}
	}

	return {
		start,
		end: chain.current,
		segments: chain.segments
	};
}

/** Append the contribution of one piece to a side chain. */
function appendPiece(
	chain: Chain,
	pc: Piece,
	h: number,
	sideSign: 1 | -1,
	P: StrokeParams,
	patches: OutContour[]
): void {
	const { seg, a, b } = pc;

	if (pc.reversed !== sideSign) {
		if (seg.line) {
			chain.lineTo(add(seg.p3, scale(perp(pc.tOut), h)));

			return;
		}

		const fitted: Cubic[] = [];

		fitCurve(offsetCurve(seg, h, b), a, b, P.tolerance, fitted);
		chain.curves(fitted);

		return;
	}

	// Reversed side: route along the source curve and patch the gap.
	const sA = at(seg, a);
	const src = segment(seg, a, b);
	const xA = offsetPoint(seg, a, h, "after");
	const xB = offsetPoint(seg, b, h, "before");

	chain.lineTo(sA);
	chain.curve(src);
	chain.lineTo(xB);

	const evo: Cubic[] = [];

	fitCurve(
		numericCurve(t => evolutePoint(seg, t, b), a, b),
		a,
		b,
		P.tolerance,
		evo
	);

	const cA = evolutePoint(seg, a, b);
	const cB = evolutePoint(seg, b, b);

	// Near patch: between the source curve and the evolute.
	{
		const c = new Chain(sA, chain.eps);

		c.curve(src);
		c.lineTo(cB);
		c.curves(reversed(evo));
		c.lineTo(sA);

		if (c.segments.length > 1) {
			patches.push({ start: sA, segments: c.segments });
		}
	}

	// Far patch: between the evolute and the (backwards running) offset curve.
	{
		const far: Cubic[] = [];

		fitCurve(
			numericCurve(t => offsetAt(seg, t, h, b), a, b),
			a,
			b,
			P.tolerance,
			far
		);

		const c = new Chain(xA, chain.eps);

		c.curves(far);
		c.lineTo(cB);
		c.curves(reversed(evo));
		c.lineTo(cA);
		c.lineTo(xA);

		if (c.segments.length > 1) {
			patches.push({ start: xA, segments: c.segments });
		}
	}
}
