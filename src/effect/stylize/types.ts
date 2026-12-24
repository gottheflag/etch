/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { CurvePath } from "../../geometry/types.js";

/** Result of {@link extrude}. */
export interface Extrusion<P = CurvePath> {
	/** The shape itself, on top. */
	front: P;
	/** The shape moved back by the depth. */
	back: P;
	/** Everything the extrusion adds behind the front (one piece). */
	body: P;
	/**
	 * The side walls, one per stretch of outline, each minus the front and
	 * ordered back to front, so painting them in order with different shades
	 * gives a solid look.
	 */
	sides: P[];
}

/** A ring of {@link multiOutline}. */
export interface OutlineRing<P = CurvePath> {
	/** Position of the ring, from the shape outwards (or inwards). */
	index: number;
	/** Distance of the ring's inner edge from the outline. */
	from: number;
	/** Distance of the ring's outer edge from the outline. */
	to: number;
	/** The ring. */
	path: P;
}
