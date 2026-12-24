/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { contourArea } from "../../geometry/measure/area.js";
import { contourContains } from "../../geometry/measure/winding.js";
import type { CurvePath } from "../../geometry/types.js";

/**
 * Group the contours of a clean region into separate shapes: each outer
 * contour (positive orientation) with the holes directly inside it.
 */
export function splitRegions(path: CurvePath): CurvePath[] {
	const outers = path.filter(c => contourArea(c) > 0).sort((a, b) => contourArea(a) - contourArea(b));
	const holes = path.filter(c => contourArea(c) <= 0);
	const groups = outers.map(o => [ o ]);

	for (const h of holes) {
		const i = outers.findIndex(o => contourContains(o, h));

		if (i >= 0) {
			groups[ i ].push(h);
		} else {
			groups.push([ h ]);
		}
	}

	return groups;
}
