/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../types.js";
import type { Curve, CurvePath, PathInput } from "../geometry/types.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { curveLength } from "../geometry/curve/length.js";
import { curvatureAt, tangentAt } from "../geometry/curve/evaluate.js";
import { fillCurves } from "../geometry/measure/fill-curves.js";
import { deviation } from "../geometry/deviation.js";
import type { SmoothOptions } from "./options.js";
import { cross, len, sub } from "../math/vector.js";

/**
 * Make joints between curves smooth: G1 aligns the two handles on one
 * tangent (keeping their lengths), G2 also adjusts the handle lengths so the
 * curvature matches across the joint. Lines and arcs are never changed;
 * their tangent (and curvature, for G2 next to an arc) is what the other
 * side is fitted to. Joints sharper than `angle` are corners and kept.
 */
export function smoothJoints(
	input: PathInput,
	options: SmoothOptions = {}
): CurvePath {
	const g2 = options.continuity === "g2";
	const cos = Math.cos(((options.angle ?? 15) * Math.PI) / 180);
	const path = toCurvePath(input);

	for (const c of path) {
		const curves = c.closed ? fillCurves(c) : c.curves;

		c.curves = curves;

		const n = curves.length;
		// Tolerance is measured against the curves as they were, so passes
		// cannot drift.
		const original = curves.slice();

		const moved = (i: number, next: Curve) => deviation(
			[
				{
					start: original[ i ].p0,
					curves: [ original[ i ] ],
					closed: false
				}
			],
			[ { start: next.p0, curves: [ next ], closed: false } ]
		).max;

		const joints: Array<[ number, number ]> = [];

		for (let i = 1; i < n; i++) {
			joints.push([ i - 1, i ]);
		}

		if (c.closed && n > 1) {
			joints.push([ n - 1, 0 ]);
		}

		// G2 adjustments interact through shared curves: a few passes settle
		// them.
		for (let pass = 0; pass < (g2 ? 12 : 1); pass++) {
			for (const [ bi, ai ] of joints) {
				const before = curves[ bi ];
				const after = curves[ ai ];
				const fixedB = before.line === true || before.arc !== undefined;
				const fixedA = after.line === true || after.arc !== undefined;

				if (fixedB && fixedA) {
					continue;
				}

				const tb = tangentAt(before, 1);
				const ta = tangentAt(after, 0);

				if (tb.x * ta.x + tb.y * ta.y < cos) {
					continue;
				} // a corner

				const next = smoothJoint(before, after, fixedB, fixedA, g2);

				if (!next) {
					continue;
				}

				if (options.tolerance !== undefined) {
					const d = Math.max(
						fixedB ? 0 : moved(bi, next[ 0 ]),
						fixedA ? 0 : moved(ai, next[ 1 ])
					);

					if (d > options.tolerance) {
						continue;
					}
				}

				curves[ bi ] = next[ 0 ];
				curves[ ai ] = next[ 1 ];
			}
		}

		// Keep the shared end points shared.
		for (let i = 1; i < n; i++) {
			curves[ i ] = {
				...curves[ i ],
				p0: curves[ i - 1 ].p3
			};
		}

		c.start = curves[ 0 ]?.p0 ?? c.start;
	}

	return path;
}

function smoothJoint(
	before: Curve,
	after: Curve,
	fixedB: boolean,
	fixedA: boolean,
	g2: boolean
): [ Curve, Curve ] | null {
	const P = after.p0;
	let hb = len(sub(P, before.p2));
	let ha = len(sub(after.p1, P));

	if (!fixedB && hb === 0) {
		hb = curveLength(before) / 3;
	}

	if (!fixedA && ha === 0) {
		ha = curveLength(after) / 3;
	}

	// The common tangent: a fixed side's, or the handle-length-weighted
	// average.
	let d: Vector;

	if (fixedB) {
		d = tangentAt(before, 1);
	} else if (fixedA) {
		d = tangentAt(after, 0);
	} else {
		const tb = tangentAt(before, 1);
		const ta = tangentAt(after, 0);

		d = {
			x: tb.x * hb + ta.x * ha,
			y: tb.y * hb + ta.y * ha
		};

		const l = len(d);

		if (l === 0) {
			return null;
		}

		d = {
			x: d.x / l,
			y: d.y / l
		};
	}

	if (g2) {
		// Curvature at a cubic end with handle length h along d: κ = (2/3) · m
		// / h², where m
		// depends only on the inner control point.
		const mb = cross(sub(P, before.p1), d);
		const ma = cross(d, sub(after.p2, P));

		const clamp = (h: number, c: Curve) => {
			const chord = len(sub(c.p3, c.p0));

			return Math.min(chord, Math.max(chord * 0.05, h));
		};

		let target: number;

		if (fixedB) {
			target = curvatureAt(before, 1);
		} else if (fixedA) {
			target = curvatureAt(after, 0);
		} else {
			const kb = (2 / 3) * mb / (hb * hb);
			const ka = (2 / 3) * ma / (ha * ha);

			if (Math.sign(kb) !== Math.sign(ka) || kb === 0) {
				return fixedB || fixedA
					? null
					: g1(before, after, d, hb, ha, fixedB, fixedA);
			}

			target = (kb + ka) / 2;
		}

		if (target !== 0) {
			if (!fixedB && mb / target > 0) {
				hb = clamp(Math.sqrt((2 / 3) * mb / target), before);
			}

			if (!fixedA && ma / target > 0) {
				ha = clamp(Math.sqrt((2 / 3) * ma / target), after);
			}
		}
	}

	return g1(before, after, d, hb, ha, fixedB, fixedA);
}

function g1(
	before: Curve,
	after: Curve,
	d: Vector,
	hb: number,
	ha: number,
	fixedB: boolean,
	fixedA: boolean
): [ Curve, Curve ] {
	const P = after.p0;

	const b: Curve = fixedB
		? before
		: {
			p0: before.p0,
			p1: before.p1,
			p2: { x: P.x - d.x * hb, y: P.y - d.y * hb },
			p3: before.p3
		};

	const a: Curve = fixedA
		? after
		: {
			p0: after.p0,
			p1: { x: P.x + d.x * ha, y: P.y + d.y * ha },
			p2: after.p2,
			p3: after.p3
		};

	return [ b, a ];
}
