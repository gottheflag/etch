/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import { fillCurves } from "../../geometry/measure/fill-curves.js";
import {
	curveLength,
	curveParamAtLength
} from "../../geometry/curve/length.js";
import { subCurve } from "../../geometry/curve/split.js";
import { tangentAt } from "../../geometry/curve/evaluate.js";
import { arcCurves } from "../../geometry/arc/curves.js";
import type { PathInput, CurvePath, Curve } from "../../geometry/types.js";
import { unite } from "../../pathfinder/operations/shape-modes.js";
import { widthAt } from "../profiles/width.js";
import type { VariableStrokeOptions } from "../options.js";
import type { WidthStop } from "../types.js";
import { cap } from "./cap.js";
import { corner } from "./corner.js";
import { left, polygon } from "./geometry.js";
import { gentle, band } from "./sides.js";
import { add, addScaled } from "../../math/vector.js";

/**
 * Stroke with a width that varies along each subpath (variable width,
 * pressure, tapering, asymmetric sides). Returns a clean filled outline.
 *
 * @example
 * ```ts
 * // Tapered at both ends, widest in the middle.
 * variableStroke(path, { width: [ { at: 0, width: 0 }, { at: 0.5, width: 12 }, { at: 1, width: 0 } ], startCap: "round", endCap: "round" });
 * ```
 */
export function variableStroke(
	input: PathInput,
	options: VariableStrokeOptions = {}
): CurvePath {
	const profile = options.width ?? 1;
	const interp = options.interpolation ?? "smooth";
	const join = options.join ?? "miter";
	const miterLimit = options.miterLimit ?? 4;
	// Empty contours stay: a zero-length subpath still draws its round or
	// square cap.
	const path = toCurvePath(input);
	let maxW = 0;

	for (let i = 0; i <= 64; i++) {
		const h = widthAt(profile, i / 64, interp);

		maxW = Math.max(maxW, h[ 0 ] + h[ 1 ]);
	}

	if (Array.isArray(profile)) {
		for (const s of profile as readonly WidthStop[]) {
			maxW = Math.max(maxW, s.width, (s.left ?? 0) + (s.right ?? 0));
		}
	}

	const tol = options.tolerance ?? Math.max(maxW, 1e-9) / 200;
	const constant = typeof profile === "number";

	// Positions where the profile has kinks (stops): curves are split there.
	const stopsAt = Array.isArray(profile)
		? (profile as readonly WidthStop[]).map(s => s.at).filter(a => a > 0
			&& a < 1)
		: [];

	const pieces: CurvePath[] = [];

	for (const c of path) {
		let curves = c.closed ? fillCurves(c) : c.curves;

		// Bands of strongly turning curves can fold over themselves and cancel
		// out under the nonzero rule: give every band a small turn (≤ 15°).
		// Circular arcs at a constant width narrower than their radius have
		// exact bands already.
		const exactArc = (s: Curve) => constant
			&& s.arc !== undefined
			&& Math.abs(s.arc.rx - s.arc.ry) <= 1e-12 * s.arc.rx
			&& s.arc.rx > (profile as number) / 2;

		// Pieces split off one input curve meet at internal joints: not
		// anchors, so no
		// line join applies there (a cusp inside a curve is always round, as in
		// SVG).
		const anchorStart = new Set<Curve>();

		curves = curves.filter(s => curveLength(s) > 0).flatMap(s => {
			const parts = exactArc(s) ? [ s ] : gentle(s, 0, maxW / 2);

			anchorStart.add(parts[ 0 ]);

			return parts;
		});

		if (curves.length === 0) {
			// A zero-length subpath: SVG draws its round or square cap as a
			// dot.
			const capStyle = options.startCap ?? "butt";
			const h = widthAt(profile, 0, interp);
			const at = c.curves[ 0 ]?.p0 ?? c.start;

			const dot = capStyle === "round" || capStyle === "square"
				? cap(capStyle,
					addScaled(at, { x: 1, y: 0 }, 0), { x: 1, y: 0 }, h)
				: null;

			if (dot) {
				const back = cap(
					capStyle,
					at,
					{ x: -1, y: 0 },
					[ h[ 1 ], h[ 0 ] ]
				);

				pieces.push([ dot ]);

				if (back) {
					pieces.push([ back ]);
				}
			}

			continue;
		}

		const lengths = curves.map(s => curveLength(s));
		const total = lengths.reduce((a, b) => a + b, 0);

		// Split at width stops.
		const split: Array<{
			c: Curve;
			s0: number;
			s1: number;
			anchor: boolean;
		}> = [];

		let acc = 0;

		curves.forEach((s, i) => {
			const a = acc / total;
			const b = (acc + lengths[ i ]) / total;
			const cuts = [ a, ...stopsAt.filter(x => x > a && x < b), b ];

			for (let k = 0; k + 1 < cuts.length; k++) {
				const t0 = curveParamAtLength(s, (cuts[ k ] - a) * total);
				const t1 = curveParamAtLength(s, (cuts[ k + 1 ] - a) * total);

				split.push({
					c: cuts.length === 2 ? s : subCurve(s, t0, t1),
					s0: cuts[ k ],
					s1: cuts[ k + 1 ],
					anchor: k === 0 && anchorStart.has(s)
				});
			}

			acc += lengths[ i ];
		});

		for (const { c: s, s0, s1 } of split) {
			const len = curveLength(s);

			// Width by arc length along this piece.
			const at = (t: number) => (constant
				? 0
				: s0 + ((s1 - s0) * (len > 0
					? curveLength(s, 0, t) / len
					: t)));

			const linear = interp === "linear" || constant;

			const lw = (t: number) => widthAt(
				profile,
				linear && s.line ? s0 + (s1 - s0) * t : at(t),
				interp
			)[ 0 ];

			const rw = (t: number) => widthAt(
				profile,
				linear && s.line ? s0 + (s1 - s0) * t : at(t),
				interp
			)[ 1 ];

			const isConstant = constant
				|| (Math.abs(lw(0) - lw(1)) < 1e-15
					&& Math.abs(lw(0.5) - lw(0)) < 1e-15
					&& Math.abs(rw(0) - rw(1)) < 1e-15
					&& Math.abs(rw(0.5) - rw(0)) < 1e-15);

			// Straight segment with linearly varying width: a trapezoid, exact.
			if (s.line && (isConstant || interp === "linear")) {
				const tt = tangentAt(s, 0);
				const n = left(tt);

				const q = polygon([
					addScaled(s.p0, n, -rw(0)),
					addScaled(s.p3, n, -rw(1)),
					addScaled(s.p3, n, lw(1)),
					addScaled(s.p0, n, lw(0))
				]);

				pieces.push([ q ]);
				continue;
			}

			const b = band(s, lw, rw, tol, isConstant);

			if (b) {
				pieces.push([ b ]);
			}
		}

		// Corners.
		const n = split.length;

		for (let i = c.closed ? 0 : 1; i < n; i++) {
			const before = split[ (i + n - 1) % n ];
			const after = split[ i ];
			const tin = tangentAt(before.c, 1);
			const tout = tangentAt(after.c, 0);
			const h = widthAt(profile, after.s0, interp);

			if (!after.anchor && tin.x * tout.x + tin.y * tout.y < 0) {
				// A cusp inside a curve: everything within the width of the
				// cusp point is covered.
				const r = Math.max(h[ 0 ], h[ 1 ]);
				const v = after.c.p0;

				if (r > 0) {
					pieces.push([
						{
							start: add(v, { x: r, y: 0 }),
							curves: arcCurves({
								center: v,
								rx: r,
								ry: r,
								rotation: 0,
								start: 0,
								sweep: 2 * Math.PI
							}),
							closed: true
						}
					]);
				}

				continue;
			}

			const piece = corner(
				after.c.p0,
				tin,
				tout,
				h,
				after.anchor ? join : "round",
				miterLimit
			);

			if (piece) {
				pieces.push([ piece ]);
			}
		}

		if (!c.closed) {
			const first = split[ 0 ].c;
			const last = split[ n - 1 ].c;
			const t0 = tangentAt(first, 0);
			const t1 = tangentAt(last, 1);
			const hs = widthAt(profile, 0, interp);
			const he = widthAt(profile, 1, interp);

			// At the start, "out" is backwards: swap the sides for the frame.
			const a = cap(
				options.startCap ?? "butt",
				first.p0,
				{ x: -t0.x, y: -t0.y },
				[ hs[ 1 ], hs[ 0 ] ]
			);

			const z = cap(options.endCap ?? "butt", last.p3, t1, he);

			if (a) {
				pieces.push([ a ]);
			}

			if (z) {
				pieces.push([ z ]);
			}
		}
	}

	if (pieces.length === 0) {
		return [];
	}

	return robustUnite(pieces, tol);
}

/**
 * Union of the stroke pieces. If the Pathfinder could not close every
 * contour (pieces meeting at nearly — not exactly — the same points), it is
 * run again with a coarser vertex tolerance, still far below the stroke's
 * own tolerance.
 */
function robustUnite(pieces: CurvePath[], tol: number): CurvePath {
	let unlinked = 0;

	const first = unite(pieces, {
		report: r => {
			unlinked = r.unlinked;
		}
	});

	if (unlinked === 0) {
		return first;
	}

	for (const t of [ tol * 1e-3, tol * 1e-2 ]) {
		const again = unite(pieces, {
			tolerance: t,
			report: r => {
				unlinked = r.unlinked;
			}
		});

		if (unlinked === 0) {
			return again;
		}
	}

	return first;
}
