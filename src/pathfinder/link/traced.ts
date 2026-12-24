/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";
import { loopContour } from "./contour.js";
import type { Directed, Arrangement, CurveSource } from "../types.js";
import { link, linkLoops } from "./loops.js";

/**
 * Link into contours and report where every curve comes from to
 * `options.provenance`.
 */
export function linkTraced(
	pieces: Directed[],
	arr: Arrangement,
	provenance?: (sources: Array<Array<CurveSource | null>>) => void
): CurvePath {
	if (!provenance) {
		return link(pieces, arr);
	}

	const out: CurvePath = [];
	const sources: Array<Array<CurveSource | null>> = [];

	for (const loop of linkLoops(pieces, arr)) {
		const { contour, origins } = loopContour(loop, arr);

		out.push(contour);
		sources.push(origins.map(d => d
			? {
				...arr.provenance[ d.origin.source ],
				t0: d.origin.t0,
				t1: d.origin.t1,
				reversed: d.reversed
			}
			: null));
	}

	provenance(sources);

	return out;
}
