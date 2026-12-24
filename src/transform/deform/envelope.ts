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
import type { CubicEdge, Envelope } from "./types.js";

const cubic = (e: CubicEdge, t: number): Vector => {
	const s = 1 - t;
	const a = s * s * s;
	const b = 3 * s * s * t;
	const c = 3 * s * t * t;
	const d = t * t * t;

	return {
		x: a * e[ 0 ].x + b * e[ 1 ].x + c * e[ 2 ].x + d * e[ 3 ].x,
		y: a * e[ 0 ].y + b * e[ 1 ].y + c * e[ 2 ].y + d * e[ 3 ].y
	};
};

/**
 * Envelope distortion: fit the path's frame into a shape bounded by four
 * cubic edges (a bilinearly blended Coons patch). The edges should meet at
 * the corners: `top[0] = left[0]`, `top[3] = right[0]`, `bottom[0] =
 * left[3]`, `bottom[3] = right[3]`.
 */
export function envelope(
	input: PathInput,
	edges: Envelope,
	options: DeformOptions = {}
): CurvePath {
	const path = toCurvePath(input);
	const b = frame(path, options);
	const p00 = edges.top[ 0 ];
	const p10 = edges.top[ 3 ];
	const p01 = edges.bottom[ 0 ];
	const p11 = edges.bottom[ 3 ];

	return warpPath(path, p => {
		const { u, v } = toUV(b, p);
		const t = cubic(edges.top, u);
		const bo = cubic(edges.bottom, u);
		const l = cubic(edges.left, v);
		const r = cubic(edges.right, v);

		const bl = (k: "x" | "y") => (1 - u) * (1 - v) * p00[ k ]
			+ u * (1 - v) * p10[ k ]
			+ (1 - u) * v * p01[ k ]
			+ u * v * p11[ k ];

		return {
			x: (1 - v) * t.x + v * bo.x + (1 - u) * l.x + u * r.x - bl("x"),
			y: (1 - v) * t.y + v * bo.y + (1 - u) * l.y + u * r.y - bl("y")
		};
	}, options);
}
