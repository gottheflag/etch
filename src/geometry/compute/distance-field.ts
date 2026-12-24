/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Vector } from "../../types.js";
import { toCurvePath } from "../convert/to-curve-path.js";
import { WindingIndex } from "../measure/winding.js";
import type { Box, PathInput } from "../types.js";
import { polylines, clamp } from "./polylines.js";
import type { ComputeOptions } from "./options.js";
import type { DistanceField } from "./types.js";

/**
 * Signed distance field of a filled path on a `width × height` grid over
 * `bounds` (default: the path's bounds plus a margin of `spread`).
 * Distances are exact to the flattened outline (within `tolerance`), signs
 * follow the fill rule.
 */
export function signedDistanceField(
	input: PathInput,
	options: ComputeOptions & {
		width: number;
		height: number;
		bounds?: Box;
		spread?: number;
		fillRule?: "nonzero" | "evenodd";
	}
): DistanceField {
	const path = toCurvePath(input);
	const segs: Array<[ Vector, Vector ]> = [];

	for (const c of polylines(path, options.tolerance)) {
		const p = c.points;
		const n = p.length;

		for (let i = 0; i + 1 < n; i++) {
			segs.push([ p[ i ], p[ i + 1 ] ]);
		}

		if (c.closed && n > 1) {
			segs.push([ p[ n - 1 ], p[ 0 ] ]);
		}
	}

	let x0 = Infinity;
	let y0 = Infinity;
	let x1 = -Infinity;
	let y1 = -Infinity;

	for (const [ a, b ] of segs) {
		for (const p of [ a, b ]) {
			x0 = Math.min(x0, p.x);
			y0 = Math.min(y0, p.y);
			x1 = Math.max(x1, p.x);
			y1 = Math.max(y1, p.y);
		}
	}

	const spread = options.spread ?? Math.max(x1 - x0, y1 - y0) * 0.1;

	const box = options.bounds
		?? {
			x: x0 - spread,
			y: y0 - spread,
			width: x1 - x0 + 2 * spread,
			height: y1 - y0 + 2 * spread
		};

	const { width: W, height: H } = options;
	const data = new Float32Array(W * H);
	// Bucket segments on a coarse grid; search rings outwards until no closer
	// segment is possible.
	const G = Math.max(1, Math.ceil(Math.sqrt(segs.length)));
	const cw = box.width / G || 1;
	const ch = box.height / G || 1;
	const grid: number[][] = Array.from({ length: G * G }, () => []);

	segs.forEach(([ a, b ], i) => {
		const gx0 = clamp(
			Math.floor((Math.min(a.x, b.x) - box.x) / cw),
			0,
			G - 1
		);

		const gx1 = clamp(
			Math.floor((Math.max(a.x, b.x) - box.x) / cw),
			0,
			G - 1
		);

		const gy0 = clamp(
			Math.floor((Math.min(a.y, b.y) - box.y) / ch),
			0,
			G - 1
		);

		const gy1 = clamp(
			Math.floor((Math.max(a.y, b.y) - box.y) / ch),
			0,
			G - 1
		);

		for (let gy = gy0; gy <= gy1; gy++) {
			for (let gx = gx0; gx <= gx1; gx++) {
				grid[ gy * G + gx ].push(i);
			}
		}
	});

	const index = new WindingIndex(path);

	const segDist = (p: Vector, [ a, b ]: [ Vector, Vector ]) => {
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const l2 = dx * dx + dy * dy;

		const t = l2 > 0
			? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1)
			: 0;

		return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
	};

	for (let j = 0; j < H; j++) {
		for (let i = 0; i < W; i++) {
			const p = {
				x: box.x + ((i + 0.5) * box.width) / W,
				y: box.y + ((j + 0.5) * box.height) / H
			};

			const gx = clamp(Math.floor((p.x - box.x) / cw), 0, G - 1);
			const gy = clamp(Math.floor((p.y - box.y) / ch), 0, G - 1);
			let best = Infinity;

			for (let r = 0; r <= G; r++) {
				// Every segment in ring r is at least (r − 1) cells away.
				if ((r - 1) * Math.min(cw, ch) > best) {
					break;
				}

				for (let yy = gy - r; yy <= gy + r; yy++) {
					for (let xx = gx - r; xx <= gx + r; xx++) {
						if (yy < 0 || xx < 0 || yy >= G || xx >= G) {
							continue;
						}

						if (Math.max(
							Math.abs(yy - gy),
							Math.abs(xx - gx)
						) !== r) {
							continue;
						}

						for (const k of grid[ yy * G + xx ]) {
							best = Math.min(best, segDist(p, segs[ k ]));
						}
					}
				}
			}

			const w = index.winding(p);

			const inside = options.fillRule === "evenodd"
				? (w & 1) === 1
				: w !== 0;

			data[ j * W + i ] = inside ? -best : best;
		}
	}

	return {
		data,
		width: W,
		height: H,
		bounds: box
	};
}
