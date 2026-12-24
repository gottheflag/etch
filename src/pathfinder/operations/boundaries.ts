/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { contourArea } from "../../geometry/measure/area.js";
import { NONE } from "../coverage.js";
import { splitRegions } from "./split-regions.js";
import type { PathfinderOptions } from "../options.js";
import type { OperandInput, Boundary } from "../types.js";
import { run } from "./run.js";

/**
 * **Boundary Extraction**: the filled shape of a path (any fill rule, any
 * crossings) as separate regions, each with its outer boundary and holes,
 * largest first. Islands inside holes are regions of their own.
 */
export function boundaries(
	path: OperandInput,
	options: PathfinderOptions = {}
): Boundary[] {
	return splitRegions(run([ path ], options, m => m !== NONE))
		.map(([ outer, ...holes ]) => ({
			outer,
			holes,
			area: contourArea(outer) + holes.reduce(
				(s, h) => s + contourArea(h),
				0
			)
		}))
		.sort((a, b) => b.area - a.area);
}
