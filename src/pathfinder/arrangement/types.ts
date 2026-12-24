/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Curve } from "../../geometry/types.js";

export interface Source {
	c: Curve;
	op: number;
	box: { x0: number; y0: number; x1: number; y1: number };
}
