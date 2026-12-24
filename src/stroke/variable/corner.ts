/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcCurves } from "../../geometry/arc/curves.js";
import { lineCurve } from "../../geometry/convert/make.js";
import type { CurveContour } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import type { Half, LineJoin } from "../types.js";
import { left, close, polygon } from "./geometry.js";
import { addScaled } from "../../math/vector.js";

/** The piece filling the outer side of a corner. */
export function corner(
	v: Vector,
	tin: Vector,
	tout: Vector,
	half: Half,
	join: LineJoin,
	miterLimit: number
): CurveContour | null {
	const cross = tin.x * tout.y - tin.y * tout.x;
	const dot = tin.x * tout.x + tin.y * tout.y;

	if (Math.abs(cross) <= 1e-12 && dot > 0) {
		return null;
	}

	// cross > 0 turns right on screen: its outer side is the left (+1).
	const side = cross > 0 ? 1 : -1;
	const d = side > 0 ? half[ 0 ] : half[ 1 ];

	if (!(d > 0)) {
		return null;
	}

	const nin = left(tin);
	const nout = left(tout);
	const A = addScaled(v, nin, side * d);
	const B = addScaled(v, nout, side * d);

	if (join === "round" || dot <= -1 + 1e-12) {
		const sweep = Math.atan2(
			(A.x - v.x) * (B.y - v.y) - (A.y - v.y) * (B.x - v.x),
			(A.x - v.x) * (B.x - v.x) + (A.y - v.y) * (B.y - v.y)
		);

		const arc = arcCurves({
			center: v,
			rx: d,
			ry: d,
			rotation: 0,
			start: Math.atan2(A.y - v.y, A.x - v.x),
			sweep: Math.abs(sweep) < 1e-15 ? side * Math.PI : sweep
		});

		arc[ 0 ] = {
			...arc[ 0 ],
			p0: A
		};
		arc[ arc.length - 1 ] = {
			...arc[ arc.length - 1 ],
			p3: B
		};

		return close([ lineCurve(v, A), ...arc, lineCurve(B, v) ]);
	}

	const sum = {
		x: nin.x + nout.x,
		y: nin.y + nout.y
	};

	const ratio = 2 / Math.hypot(sum.x, sum.y);

	const tip = addScaled(
		v,
		sum,
		(side * d) / (1 + nin.x * nout.x + nin.y * nout.y)
	);

	if (join === "miter" && ratio <= miterLimit) {
		return polygon([ v, A, tip, B ]);
	}

	if (join === "miter-clip" && ratio > miterLimit) {
		const b = {
			x: (tip.x - v.x) / Math.hypot(tip.x - v.x, tip.y - v.y),
			y: (tip.y - v.y) / Math.hypot(tip.x - v.x, tip.y - v.y)
		};

		const limit = miterLimit * d;
		const reach = (from: Vector, dir: Vector) => (limit - ((from.x - v.x) * b.x + (from.y - v.y) * b.y)) / (dir.x * b.x + dir.y * b.y);
		const u1 = reach(A, tin);
		const u2 = reach(B, { x: -tout.x, y: -tout.y });

		if (u1 > 0 && u2 > 0) {
			return polygon([ v, A,
				addScaled(A, tin, u1),
				addScaled(B, tout, -u2), B ]);
		}
	}

	if (join === "miter-clip") {
		return polygon([ v, A, tip, B ]);
	}

	return polygon([ v, A, B ]);
}
