/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { arcCurves } from "../../geometry/arc/curves.js";
import { lineCurve } from "../../geometry/convert/make.js";
import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { CurveContour } from "../../geometry/types.js";
import type { Matrix } from "../../transform/matrix/types.js";
import { transformPath } from "../../transform/matrix/apply.js";
import type { Vector } from "../../types.js";
import type { CapStyle, Half } from "../types.js";
import { left, polygon, close } from "./geometry.js";
import { addScaled } from "../../math/vector.js";

/**
 * The cap piece at an open end: `p` the end point, `t` pointing out of the
 * path.
 */
export function cap(
	style: CapStyle,
	p: Vector,
	t: Vector,
	half: Half
): CurveContour | null {
	const n = left(t);
	const pl = addScaled(p, n, half[ 0 ]);
	const pr = addScaled(p, n, -half[ 1 ]);
	const w = half[ 0 ] + half[ 1 ];

	if (!(w > 0)) {
		return null;
	}

	if (style === "butt") {
		return null;
	}

	if (style === "square") {
		return polygon([ pr,
			addScaled(pr, t, w / 2),
			addScaled(pl, t, w / 2), pl ]);
	}

	const mid = {
		x: (pl.x + pr.x) / 2,
		y: (pl.y + pr.y) / 2
	};

	if (style === "round") {
		const a0 = Math.atan2(pr.y - mid.y, pr.x - mid.x);

		// From the right corner round the front to the left corner.
		const sweep = Math.PI * ((pr.x - mid.x) * t.y - (pr.y - mid.y) * t.x > 0
			? 1
			: -1);

		const arc = arcCurves({
			center: mid,
			rx: w / 2,
			ry: w / 2,
			rotation: 0,
			start: a0,
			sweep
		});

		arc[ 0 ] = {
			...arc[ 0 ],
			p0: pr
		};
		arc[ arc.length - 1 ] = {
			...arc[ arc.length - 1 ],
			p3: pl
		};

		return close([ ...arc, lineCurve(pl, pr) ]);
	}

	// Custom shape in the end's frame (x out along t, y towards the right,
	// units of w).
	const m: Matrix = {
		a: t.x * w,
		b: t.y * w,
		c: -n.x * w,
		d: -n.y * w,
		e: mid.x,
		f: mid.y
	};

	const shape = transformPath(toCurvePath(style.shape), m);

	return shape.length ? shape[ 0 ] : null;
}
