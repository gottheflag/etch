/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";

/** A cubic edge: four control points. */
export type CubicEdge = readonly [ Vector, Vector, Vector, Vector ];

/** The four sides of an envelope (see {@link envelope}). */
export interface Envelope {
	/** Top edge, left → right. */
	top: CubicEdge;
	/** Right edge, top → bottom. */
	right: CubicEdge;
	/** Bottom edge, left → right. */
	bottom: CubicEdge;
	/** Left edge, top → bottom. */
	left: CubicEdge;
}
