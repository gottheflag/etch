/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { toCurvePath } from "../../../geometry/convert/to-curve-path.js";
import type { PathInput, CurvePath } from "../../../geometry/types.js";
import type { Vector } from "../../../types.js";
import { warpPath } from "../../warp.js";
import { frame, toUV } from "../frame.js";
import type { DeformOptions } from "../options.js";

/**
 * Mesh warp: `grid` is a `rows × columns` array of points (at least 2 × 2)
 * that the evenly spaced points of the frame move to. Between grid points
 * the mapping is a smooth bicubic (Catmull–Rom) interpolation, so the mesh
 * points are hit exactly and the deformation has no creases.
 */
export function meshWarp(
	input: PathInput,
	grid: readonly (readonly Vector[])[],
	options: DeformOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, options);
	const rows = grid.length;
	const cols = grid[ 0 ]?.length ?? 0;

	if (rows < 2 || cols < 2 || grid.some(r => r.length !== cols)) {
		throw new RangeError("meshWarp: grid must be at least 2 × 2 and rectangular");
	}

	const at = (i: number, j: number): Vector => {
		// Extrapolate linearly past the edges (keeps the edge spans
		// straight-ish).
		const ci = Math.min(Math.max(i, 0), rows - 1);
		const cj = Math.min(Math.max(j, 0), cols - 1);
		let p = grid[ ci ][ cj ];

		if (i !== ci) {
			const q = grid[ ci === 0 ? 1 : rows - 2 ][ cj ];

			p = {
				x: 2 * p.x - q.x,
				y: 2 * p.y - q.y
			};
		}

		if (j !== cj) {
			const q = grid[ ci ][ cj === 0 ? 1 : cols - 2 ];

			p = {
				x: 2 * p.x - q.x,
				y: 2 * p.y - q.y
			};
		}

		return p;
	};

	const cr = (
		p0: Vector,
		p1: Vector,
		p2: Vector,
		p3: Vector,
		t: number
	): Vector => {
		const t2 = t * t;
		const t3 = t2 * t;

		const f = (
			a: number,
			b: number,
			c: number,
			d: number
		) => 0.5 * (2 * b
			+ (-a + c) * t
			+ (2 * a - 5 * b + 4 * c - d) * t2
			+ (-a + 3 * b - 3 * c + d) * t3);

		return {
			x: f(p0.x, p1.x, p2.x, p3.x),
			y: f(p0.y, p1.y, p2.y, p3.y)
		};
	};

	return warpPath(path, p => {
		const { u, v } = toUV(b, p);
		const x = u * (cols - 1);
		const y = v * (rows - 1);
		const j = Math.min(Math.max(Math.floor(x), 0), cols - 2);
		const i = Math.min(Math.max(Math.floor(y), 0), rows - 2);
		const tx = x - j;
		const ty = y - i;

		const rowsAt = [ -1, 0, 1, 2 ].map(di => cr(
			at(i + di, j - 1),
			at(i + di, j),
			at(i + di, j + 1),
			at(i + di, j + 2),
			tx
		));

		return cr(rowsAt[ 0 ], rowsAt[ 1 ], rowsAt[ 2 ], rowsAt[ 3 ], ty);
	}, options);
}
