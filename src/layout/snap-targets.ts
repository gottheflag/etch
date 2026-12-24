/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { pointAt } from "../geometry/curve/evaluate.js";
import { bounds } from "../geometry/measure/bounds.js";
import { intersections } from "../geometry/intersect/path.js";
import type { PathInput } from "../geometry/types.js";
import type { SnapTargetOptions } from "./options.js";
import type { SnapTarget } from "./types.js";

/** Collect snap targets from paths (precompute once per drag). */
export function snapTargets(
	paths: readonly PathInput[],
	options: SnapTargetOptions = {}
): SnapTarget[] {
	const out: SnapTarget[] = [];
	const curvePaths = paths.map(p => toCurvePath(p));

	curvePaths.forEach((path, source) => {
		for (const c of path) {
			if (options.anchors !== false) {
				out.push({ point: { ...c.start }, kind: "anchor", source });

				for (const s of c.curves) {
					out.push({ point: { ...s.p3 }, kind: "anchor", source });
				}
			}

			if (options.midpoints !== false) {
				for (const s of c.curves) {
					out.push({
						point: pointAt(s, 0.5),
						kind: "midpoint",
						source
					});
				}
			}
		}

		const b = bounds(path);

		if (b) {
			if (options.centers !== false) {
				out.push({
					point: { x: b.x + b.width / 2, y: b.y + b.height / 2 },
					kind: "center",
					source
				});
			}

			if (options.bounds !== false) {
				for (const p of [
					{ x: b.x, y: b.y },
					{ x: b.x + b.width, y: b.y },
					{ x: b.x, y: b.y + b.height },
					{ x: b.x + b.width, y: b.y + b.height }
				]) {
					out.push({ point: p, kind: "bounds", source });
				}
			}
		}
	});

	if (options.intersections) {
		for (let i = 0; i < curvePaths.length; i++) {
			for (const h of intersections(curvePaths[ i ])) {
				out.push({ point: h.point, kind: "intersection", source: i });
			}

			for (let j = i + 1; j < curvePaths.length; j++) {
				for (const h of intersections(
					curvePaths[ i ],
					curvePaths[ j ]
				)) {
					out.push({
						point: h.point,
						kind: "intersection",
						source: i
					});
				}
			}
		}
	}

	return out;
}
