/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Path } from "../../path/path.js";
import type { Primitive } from "../../geometry/recognize/types.js";
import type { RGB, SketchKind } from "../types.js";

/** A colour layer of {@link colors}. */
export interface Layer {
	/** `#rrggbb`. */
	color: string;
	rgb: RGB;
	path: Path;
	/** Pixels of exactly this colour. */
	pixels: number;
}

/** A shape found by {@link shapes}. */
export interface Shape {
	primitive: Primitive;
	path: Path;
	/** The outline of a hole (empty inside, ink around it). */
	hole: boolean;
}

/** A cleaned stroke of {@link sketch}. */
export interface Stroke {
	kind: SketchKind;
	path: Path;
	primitive?: Primitive;
	closed: boolean;
}
