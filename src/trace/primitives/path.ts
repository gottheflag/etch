/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { reversePath } from "../../edit/reverse.js";
import type { CurvePath, CurveContour } from "../../geometry/types.js";
import { ellipsePath } from "../../shape/ellipse.js";
import { rectPath } from "../../shape/rect.js";
import { transformPath } from "../../transform/matrix/apply.js";
import type { Vector } from "../../types.js";
import type { Primitive } from "../../geometry/recognize/types.js";
import { polygonArea } from "../polygon.js";

/**
 * The path of a primitive; `positive` picks the orientation (positive `area()`,
 * clockwise on screen).
 */
export function primitivePath(p: Primitive, positive = true): CurvePath {
	let path: CurvePath;

	if (p.kind === "ellipse") {
		path = transformPath(
			ellipsePath(0, 0, p.rx, p.ry),
			rotateAt(p.center, p.rotation)
		);
	} else if (p.kind === "rect") {
		path = transformPath(
			rectPath({
				x: -p.width / 2,
				y: -p.height / 2,
				width: p.width,
				height: p.height,
				radius: p.radius
			}),
			rotateAt(p.center, p.rotation)
		);
	} else {
		const pts = p.points;

		const curves = pts.slice(0, -1).map((a, i) => {
			const b = pts[ i + 1 ];

			return {
				p0: { ...a },
				p1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
				p2: {
					x: a.x + (2 * (b.x - a.x)) / 3,
					y: a.y + (2 * (b.y - a.y)) / 3
				},
				p3: { ...b },
				line: true
			};
		});

		// The closing side back to the start is implicit.
		const contour: CurveContour = {
			start: { ...pts[ 0 ] },
			closed: true,
			curves
		};

		path = [ contour ];

		return (polygonArea(pts) >= 0) === positive ? path : reversePath(path);
	}

	return positive ? path : reversePath(path);
}

function rotateAt(c: Vector, a: number) {
	const cos = Math.cos(a);
	const sin = Math.sin(a);

	return {
		a: cos,
		b: sin,
		c: -sin,
		d: cos,
		e: c.x,
		f: c.y
	};
}
