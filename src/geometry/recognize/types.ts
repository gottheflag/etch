/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";

/** A primitive shape recognized by {@link recognizeShape}. */
export type Primitive = {
		kind: "rect";
		center: Vector;
		width: number;
		height: number;
		rotation: number;
		radius: number;
	}
	| {
		kind: "ellipse";
		center: Vector;
		rx: number;
		ry: number;
		rotation: number;
	}
	| { kind: "polygon"; points: Vector[]; regular: boolean };

/** An ellipse: centre, radii and rotation (radians). */
export interface Ellipse {
	center: Vector;
	rx: number;
	ry: number;
	rotation: number;
}

/**
 * A point on the conic, optionally with the tangent direction there, and a
 * weight.
 */
export interface Constraint {
	p: Vector;
	tangent?: Vector;
	weight: number;
}
