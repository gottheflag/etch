/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";

/** One `A` command: radii, rotation (degrees), flags and the end point. */
export interface ArcCommand {
	rx: number;
	ry: number;
	rotation: number;
	large: boolean;
	sweep: boolean;
	end: Vector;
}
