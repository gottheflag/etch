/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import type { PathInput } from "../types.js";
import { nearestPoint } from "./nearest.js";

/**
 * Whether `p` is within `tolerance` of the outline (stroke hit testing; pass
 * half the stroke width plus a pick radius).
 */
export function hitStroke(
	input: PathInput,
	p: Vector,
	tolerance: number
): boolean {
	const n = nearestPoint(input, p);

	return n !== null && n.distance <= tolerance;
}
