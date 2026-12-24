/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { lineCurve } from "../geometry/convert/make.js";
import type { CurvePath, Curve } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { arcCurves, chain } from "./curves.js";
import type { RectOptions } from "./options.js";

/**
 * Rectangle with optional per-corner radii, drawn clockwise on screen from the
 * top-left.
 */
export function rectPath(o: RectOptions): CurvePath {
	const { x, y, width: w, height: h } = o;

	if (!(w > 0 && h > 0)) {
		return [];
	}

	let [ tl, tr, br, bl ] = typeof o.radius === "number" || o.radius === undefined
		? [ o.radius ?? 0, o.radius ?? 0, o.radius ?? 0, o.radius ?? 0 ]
		: o.radius;

	[ tl, tr, br, bl ] = [ tl, tr, br, bl ].map(r => Math.max(0, r));

	const f = Math.min(
		1,
		w / (tl + tr || Infinity),
		w / (bl + br || Infinity),
		h / (tl + bl || Infinity),
		h / (tr + br || Infinity)
	);

	[ tl, tr, br, bl ] = [ tl * f, tr * f, br * f, bl * f ];

	const curves: Curve[] = [];

	const line = (a: Vector, b: Vector) => {
		if (a.x !== b.x || a.y !== b.y) {
			curves.push(lineCurve(a, b));
		}
	};

	const corner = (cx: number, cy: number, r: number, a0: number) => {
		if (r > 0) {
			curves.push(...arcCurves(
				{ x: cx, y: cy },
				r,
				r,
				a0,
				a0 + Math.PI / 2
			));
		}
	};

	line({ x: x + tl, y }, { x: x + w - tr, y });
	corner(x + w - tr, y + tr, tr, -Math.PI / 2);
	line({ x: x + w, y: y + tr }, { x: x + w, y: y + h - br });
	corner(x + w - br, y + h - br, br, 0);
	line({ x: x + w - br, y: y + h }, { x: x + bl, y: y + h });
	corner(x + bl, y + h - bl, bl, Math.PI / 2);
	line({ x, y: y + h - bl }, { x, y: y + tl });
	corner(x + tl, y + tl, tl, Math.PI);

	return [ chain(curves, true) ];
}
