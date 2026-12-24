/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { transformArc } from "../../geometry/arc/edit.js";
import { arcCurve } from "../../geometry/arc/curves.js";
import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import type { Matrix } from "./types.js";

/** Apply a matrix to a point. */
export function transformPoint(m: Matrix, p: Vector): Vector {
	return {
		x: m.a * p.x + m.c * p.y + m.e,
		y: m.b * p.x + m.d * p.y + m.f
	};
}

/**
 * Apply a matrix to geometry. Bézier curves are affine-invariant, so the
 * result is exact (arcs in path data are converted to cubics first).
 */
export function transformPath(input: PathInput, m: Matrix): CurvePath {
	const path = toCurvePath(input);
	const t = (p: Vector) => transformPoint(m, p);

	return path.map(c => ({
		start: t(c.start),
		curves: c.curves.map(s => {
			const out = {
				p0: t(s.p0),
				p1: t(s.p1),
				p2: t(s.p2),
				p3: t(s.p3)
			} as CurvePath[ number ][ "curves" ][ number ];

			if (s.line) {
				out.line = true;
			}

			// An affine image of an elliptical arc is an elliptical arc: keep
			// it exact.
			if (s.arc) {
				return arcCurve(transformArc(s.arc, m), out.p0, out.p3);
			}

			return out;
		}),
		closed: c.closed
	}));
}
