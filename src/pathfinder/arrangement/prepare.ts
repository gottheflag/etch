/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { curveControlBounds } from "../../geometry/curve/bounds.js";
import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { fillCurves } from "../../geometry/measure/fill-curves.js";
import { translateArc } from "../../geometry/arc/edit.js";
import type { Curve, PathInput, CurvePath } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import type { FillRule } from "../../geometry/types.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput, Operand } from "../types.js";

function isOperand(x: OperandInput): x is Operand {
	return typeof x === "object"
		&& x !== null
		&& !Array.isArray(x)
		&& "path" in x;
}

export function boxOf(c: Curve) {
	const b = curveControlBounds(c);

	return {
		x0: b.x,
		y0: b.y,
		x1: b.x + b.width,
		y1: b.y + b.height
	};
}

/**
 * Close the operands into fill contours and move them into a local frame
 * centred on their bounds. Working near the origin keeps the default
 * tolerances proportional to the size of the geometry rather than to its
 * distance from the origin (a 100-unit shape at x = 1e8 is as robust as one
 * at x = 0).
 */
export function prepare(
	operands: readonly OperandInput[],
	cuts: readonly PathInput[],
	options: PathfinderOptions
) {
	const raw: CurvePath[] = [];
	const rules: FillRule[] = [];
	// Original contour index of every kept contour (empty ones are dropped).
	const contourIndex: number[][] = [];

	for (const o of operands) {
		const path = toCurvePath(isOperand(o) ? o.path : o);

		const closed = path.map((c, i) => ({
			c: { start: c.start, curves: fillCurves(c), closed: true },
			i
		})).filter(x => x.c.curves.length > 0);

		raw.push(closed.map(x => x.c));
		contourIndex.push(closed.map(x => x.i));
		rules.push((isOperand(o) ? o.fillRule : undefined)
			?? options.fillRule
			?? "nonzero");
	}

	const rawCuts = cuts.map(c => toCurvePath(c));

	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;
	let magnitude = 0;

	const visit = (p: Vector) => {
		if (p.x < x0) {
			x0 = p.x;
		}

		if (p.x > x1) {
				x1 = p.x;
			}

		if (p.y < y0) {
			y0 = p.y;
		}

		if (p.y > y1) {
				y1 = p.y;
			}

		magnitude = Math.max(magnitude, Math.abs(p.x), Math.abs(p.y));
	};

	for (const p of raw) {
		for (const c of p) {
			for (const s of c.curves) {
				visit(s.p0);
				visit(s.p1);
				visit(s.p2);
				visit(s.p3);
			}
		}
	}

	const offset: Vector = x0 <= x1
		? { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }
		: { x: 0, y: 0 };

	for (const p of rawCuts) {
		for (const c of p) {
			for (const s of c.curves) {
				visit(s.p0);
				visit(s.p3);
			}
		}
	}

	const move = (p: Vector): Vector => ({
		x: p.x - offset.x,
		y: p.y - offset.y
	});

	const local = (path: CurvePath): CurvePath => path.map(c => ({
		start: move(c.start),
		closed: c.closed,
		curves: c.curves.map(s => {
			const out: Curve = {
				...s,
				p0: move(s.p0),
				p1: move(s.p1),
				p2: move(s.p2),
				p3: move(s.p3)
			};

			if (s.arc) {
				out.arc = translateArc(s.arc, -offset.x, -offset.y);
			}

			return out;
		})
	}));

	const paths = raw.map(local);
	const cutPaths = rawCuts.map(local);

	let scale = 0;

	for (const p of [ ...paths, ...cutPaths ]) {
		for (const c of p) {
			for (const s of c.curves) {
				scale = Math.max(
					scale,
					Math.abs(s.p0.x),
					Math.abs(s.p0.y),
					Math.abs(s.p3.x),
					Math.abs(s.p3.y)
				);
			}
		}
	}

	if (scale === 0) {
		scale = 1;
	}

	// Never below what the input coordinates can resolve.
	const resolution = magnitude * 1e-13;
	const tolerance = options.tolerance ?? Math.max(scale * 1e-7, resolution);

	return {
		paths,
		cutPaths,
		rules,
		offset,
		tolerance,
		hitEps: Math.max(scale * 1e-9, resolution * 0.1),
		contourIndex
	};
}
