/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { round } from "../../math/basic.js";
import type { Segment } from "../../types.js";
import type { PathInput } from "../types.js";
import { eachCommand, isArcCommand, closesAt } from "./commands.js";
import type { PathDataOptions } from "./options.js";
import { curvesOf } from "./to-curve-path.js";

/**
 * Convert to absolute path segments (`M`, `L`, `C`, `A`, `Z`; `A` only for arc
 * curves unless `arcs: false`).
 */
export function toSegments(
	input: PathInput,
	options: PathDataOptions = {}
): Segment[] {
	const path = curvesOf(input);
	const p = options.precision ?? 12;
	const n = (x: number) => round(x, p);
	const out: Segment[] = [];

	for (const c of path) {
		out.push({ command: "M", values: [ n(c.start.x), n(c.start.y) ] });

		const last = c.curves.length - 1;

		eachCommand(c, options.arcs ?? true, (s, i) => {
			if (isArcCommand(s)) {
				out.push({
					command: "A",
					values: [
						n(s.rx),
						n(s.ry),
						n(s.rotation),
						s.large ? 1 : 0,
						s.sweep ? 1 : 0,
						n(s.end.x),
						n(s.end.y)
					]
				});

				return;
			}

			if (c.closed && i === last && closesAt(s, c.start)) {
				return;
			}

			out.push(s.line
				? { command: "L", values: [ n(s.p3.x), n(s.p3.y) ] }
				: {
					command: "C",
					values: [
						n(s.p1.x),
						n(s.p1.y),
						n(s.p2.x),
						n(s.p2.y),
						n(s.p3.x),
						n(s.p3.y)
					]
				});
		});

		if (c.closed) {
			out.push({ command: "Z", values: [] });
		}
	}

	return out;
}
