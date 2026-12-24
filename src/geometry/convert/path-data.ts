/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { round } from "../../math/basic.js";
import type { PathInput } from "../types.js";
import { eachCommand, isArcCommand, closesAt } from "./commands.js";
import type { PathDataOptions } from "./options.js";
import { curvesOf } from "./to-curve-path.js";

/**
 * Serialize to SVG path data using only `M`, `L`, `C` and `Z` commands.
 * A closing straight line that ends at the start point is folded into `Z`.
 */
export function toPathData(
	input: PathInput,
	options: PathDataOptions = {}
): string {
	const path = curvesOf(input);
	const p = options.precision ?? 3;
	const f = (x: number) => String(round(x, p));
	let d = "";

	for (const c of path) {
		d += `M${f(c.start.x)} ${f(c.start.y)}`;

		const last = c.curves.length - 1;

		eachCommand(c, options.arcs ?? true, (s, i) => {
			if (isArcCommand(s)) {
				d += `A${f(s.rx)} ${f(s.ry)} ${f(s.rotation)} ${s.large ? 1 : 0} ${s.sweep ? 1 : 0} ${f(s.end.x)} ${f(s.end.y)}`;

				return;
			}

			if (c.closed && i === last && closesAt(s, c.start)) {
				return;
			}

			d += s.line
				? `L${f(s.p3.x)} ${f(s.p3.y)}`
				: `C${f(s.p1.x)} ${f(s.p1.y)} ${f(s.p2.x)} ${f(s.p2.y)} ${f(s.p3.x)} ${f(s.p3.y)}`;
		});

		if (c.closed) {
			d += "Z";
		}
	}

	return d;
}
