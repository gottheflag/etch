/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve } from "../../geometry/types.js";
import type { Vector } from "../../types.js";

export interface Prepared {
	curves: Curve[];
	closed: boolean;
	area: number;
	center: Vector;
	hole: boolean;
}
