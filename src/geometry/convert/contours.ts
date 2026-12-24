/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Contour, Point } from "../../types.js";
import type { PathInput } from "../types.js";
import { closesAt } from "./commands.js";
import { curvesOf } from "./to-curve-path.js";

/** Convert to on/off-curve contours (the model used by the font tooling). */
export function toContours(input: PathInput): Contour[] {
	const path = curvesOf(input);

	return path.map(c => {
		const pts: Point[] = [
			{ x: c.start.x, y: c.start.y, onCurve: true, on: true }
		];

		const last = c.curves.length - 1;

		c.curves.forEach((s, i) => {
			const closingPoint = c.closed && i === last;

			if (closingPoint && closesAt(s, c.start)) {
				return;
			}

			if (!s.line) {
				pts.push(
					{ x: s.p1.x, y: s.p1.y, onCurve: false, on: false },
					{ x: s.p2.x, y: s.p2.y, onCurve: false, on: false }
				);
			}

			if (!closingPoint) {
				pts.push({ x: s.p3.x, y: s.p3.y, onCurve: true, on: true });
			}
		});

		return {
			points: pts,
			closed: c.closed
		};
	});
}
