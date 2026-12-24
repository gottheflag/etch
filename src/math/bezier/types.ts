/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ArcInfo } from "../../geometry/types.js";
import type { Vector } from "../../types.js";

/** A cubic Bézier segment. `line: true` marks a straight segment. */
export interface Cubic {
	p0: Vector;
	p1: Vector;
	p2: Vector;
	p3: Vector;
	line?: boolean;
	/**
	 * Exact arc this cubic approximates (carried through parsing, ignored by
	 * the stroker).
	 */
	arc?: ArcInfo;
}
