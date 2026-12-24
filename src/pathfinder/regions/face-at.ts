/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { WindingIndex } from "../../geometry/measure/winding.js";
import type { Vector } from "../../types.js";
import type { RegionGraph } from "../types.js";

/** The face containing `point`, or `-1`. */
export function faceAt(graph: RegionGraph, point: Vector): number {
	for (const f of graph.faces) {
		if (new WindingIndex(f.path).winding(point) !== 0) {
			return f.id;
		}
	}

	return -1;
}
