/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { sameEllipse } from "../arc/same-ellipse.js";
import type { CurveContour, Curve } from "../types.js";
import type { ArcCommand } from "./types.js";

/**
 * Walk a contour's curves, grouping runs of arc curves that continue one
 * another on the same ellipse. `emit` receives either a curve or an arc run.
 */
export function eachCommand(
	c: CurveContour,
	arcs: boolean,
	emit: (s: Curve | ArcCommand, index: number) => void
): void {
	const n = c.curves.length;
	let i = 0;

	while (i < n) {
		const s = c.curves[ i ];

		if (!arcs || !s.arc) {
			emit(s, i);
			i++;
			continue;
		}

		const first = s.arc;
		const scale = Math.max(first.rx, first.ry, 1e-300);
		let total = first.sweep;
		let j = i + 1;

		while (j < n) {
			const a = c.curves[ j ].arc;

			if (!a
				|| Math.sign(a.sweep) !== Math.sign(first.sweep)
				|| Math.abs(total + a.sweep) >= 2 * Math.PI - 1e-9) {
				break;
			}

			if (!sameEllipse(first, a, scale * 1e-9)) {
				break;
			}

			// Continues where the run stopped (angles equal modulo 2π)?
			const gap = a.start - (first.start + total);

			if (Math.abs(gap - 2 * Math.PI * Math.round(gap / (2 * Math.PI))) > 1e-9) {
				break;
			}

			total += a.sweep;
			j++;
		}

		// An ellipse turned by 180° is the same ellipse: report the rotation in
		// (−90°, 90°],
		// and 0 for circles.
		let deg = Math.abs(first.rx - first.ry) <= scale * 1e-12
			? 0
			: (first.rotation * 180) / Math.PI;

		deg -= 180 * Math.ceil((deg - 90) / 180);

		if (Math.abs(deg) < 1e-12) {
			deg = 0;
		}

		emit(
			{
				rx: first.rx,
				ry: first.ry,
				rotation: deg,
				large: Math.abs(total) > Math.PI,
				sweep: total > 0,
				end: c.curves[ j - 1 ].p3
			},
			j - 1
		);
		i = j;
	}
}

export const isArcCommand = (s: Curve | ArcCommand): s is ArcCommand => "end" in s;

export function closesAt(c: Curve, p: Vector): boolean {
	return c.line === true && c.p3.x === p.x && c.p3.y === p.y;
}
