/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../geometry/types.js";
import type { Vector } from "../../types.js";
import { warpPath } from "../warp.js";
import { frame, toUV } from "./frame.js";
import type { DeformOptions } from "./options.js";

/**
 * Free-form deformation: a lattice of `rows × columns` control points
 * (at least 2 × 2) over the frame. The mapping is the tensor-product
 * Bernstein polynomial of the lattice, so moving one control point pulls
 * the whole shape smoothly, like a Bézier surface. An undisturbed, evenly
 * spaced lattice leaves the path unchanged.
 */
export function freeFormDeform(
	input: PathInput,
	lattice: readonly (readonly Vector[])[],
	options: DeformOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, options);
	const rows = lattice.length;
	const cols = lattice[ 0 ]?.length ?? 0;

	if (rows < 2 || cols < 2 || lattice.some(r => r.length !== cols)) {
		throw new RangeError("freeFormDeform: lattice must be at least 2 × 2 and rectangular");
	}

	const binom = (n: number) => {
		const c = [ 1 ];

		for (let k = 1; k <= n; k++) {
			c.push((c[ k - 1 ] * (n - k + 1)) / k);
		}

		return c;
	};

	const bu = binom(cols - 1);
	const bv = binom(rows - 1);

	const basis = (c: number[], t: number) => c.map((k, i) => k * t ** i * (1 - t) ** (c.length
		- 1
		- i));

	return warpPath(path, p => {
		const { u, v } = toUV(b, p);
		const wu = basis(bu, u);
		const wv = basis(bv, v);
		let x = 0;
		let y = 0;

		for (let i = 0; i < rows; i++) {
			for (let j = 0; j < cols; j++) {
				const w = wv[ i ] * wu[ j ];

				x += w * lattice[ i ][ j ].x;
				y += w * lattice[ i ][ j ].y;
			}
		}

		return {
			x,
			y
		};
	}, options);
}
