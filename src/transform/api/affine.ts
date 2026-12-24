/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PathInput } from "../../geometry/types.js";
import { Path } from "../../path/path.js";
import type { Vector } from "../../types.js";
import { type Matrix } from "../matrix/types.js";
import {
	translation,
	rotation,
	scaling,
	skewing,
	reflection
} from "../matrix/create.js";
import { transformPath } from "../matrix/apply.js";

/** The path transformed by `matrix`. */
export function apply(path: PathInput, matrix: Matrix): Path {
	return Path.fromCurves(transformPath(path, matrix));
}

/** The path moved by `(tx, ty)`. */
export function translate(path: PathInput, tx: number, ty = 0): Path {
	return apply(path, translation(tx, ty));
}

/**
 * The path rotated by `degrees` (clockwise in SVG's Y-down space) about
 * `origin` (default `(0, 0)`).
 */
export function rotate(
	path: PathInput,
	degrees: number,
	origin?: Vector
): Path {
	return apply(path, rotation(degrees, origin));
}

/** The path scaled by `(sx, sy)` about `origin` (default `(0, 0)`). */
export function scale(
	path: PathInput,
	sx: number,
	sy = sx,
	origin?: Vector
): Path {
	return apply(path, scaling(sx, sy, origin));
}

/** The path skewed by `ax` / `ay` degrees about `origin` (default `(0, 0)`). */
export function skew(
	path: PathInput,
	ax: number,
	ay = 0,
	origin?: Vector
): Path {
	return apply(path, skewing(ax, ay, origin));
}

/**
 * The path mirrored across the vertical (`"x"`) or horizontal (`"y"`) axis
 * through `origin`.
 */
export function reflect(
	path: PathInput,
	axis: "x" | "y",
	origin?: Vector
): Path {
	return apply(path, reflection(axis, origin));
}
