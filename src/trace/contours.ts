/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Iso-contours of a pixel field (marching squares), as closed polygons in
 * pixel coordinates: pixel `(i, j)` covers `[i, i + 1] × [j, j + 1]` and its
 * value sits at its centre. Crossings are interpolated linearly, so an
 * anti-aliased image gives sub-pixel outlines. Contours are oriented like
 * filled shapes: outer boundaries with positive `area()` (clockwise on
 * screen), holes negative, so `nonzero` and `evenodd` fill them the same.
 */

import type { Vector } from "../types.js";
import type { Field } from "./types.js";

/**
 * Closed polygons separating `value > level` from the rest. Outside the
 * image counts as empty, so every contour closes; where ink touches the
 * image's edge, the contour runs along that edge. Ambiguous (saddle) cells
 * are resolved by the cell's mean value.
 */
export function isoContours(field: Field, level: number): Vector[][] {
	const { width: W, height: H, data } = field;
	// Padded grid: sample (i, j) of the padding is pixel (i − 1, j − 1),
	// centred at (i − 0.5, j − 0.5).
	const PW = W + 2;
	const PH = H + 2;
	const pad = (i: number, j: number) => i < 1 || j < 1 || i > W || j > H;

	const value = (i: number, j: number) => (pad(i, j)
		? 0
		: data[ (j - 1) * W + (i - 1) ]);

	const inside = (i: number, j: number) => value(i, j) > level;

	// Each crossing lies on one grid edge: horizontal edge (i, j)–(i+1, j) →
	// 2·(j·PW + i), vertical (i, j)–(i, j+1) → +1.
	const point = (id: number): Vector => {
		const e = id >> 1;
		const i = e % PW;
		const j = (e - i) / PW;
		const [ i2, j2 ] = id & 1 ? [ i, j + 1 ] : [ i + 1, j ];
		const a = value(i, j);
		const b = value(i2, j2);

		// Against the padding the crossing is the image edge itself, whatever
		// the level.
		const t = pad(i, j) !== pad(i2, j2) || a === b
			? 0.5
			: Math.min(1, Math.max(0, (level - a) / (b - a)));

		return {
			x: i - 0.5 + (i2 - i) * t,
			y: j - 0.5 + (j2 - j) * t
		};
	};

	const next = new Map<number, number>();
	const via = new Map<number, Vector>();

	for (let j = 0; j + 1 < PH; j++) {
		for (let i = 0; i + 1 < PW; i++) {
			const tl = inside(i, j);
			const tr = inside(i + 1, j);
			const br = inside(i + 1, j + 1);
			const bl = inside(i, j + 1);

			if (tl === tr && tr === br && br === bl) {
				continue;
			}

			// Edges clockwise on screen: top, right, bottom, left, with the
			// corners they run between.
			const edges: Array<[ number, boolean, boolean ]> = [
				[ 2 * (j * PW + i), tl, tr ],
				[ 2 * (j * PW + i + 1) + 1, tr, br ],
				[ 2 * ((j + 1) * PW + i), br, bl ],
				[ 2 * (j * PW + i) + 1, bl, tl ]
			];

			// Crossings in clockwise order: "out" where the cell boundary
			// leaves the inside, otherwise "in".
			const cross: Array<{ id: number; out: boolean }> = [];

			for (const [ id, a, b ] of edges) {
				if (a !== b) {
					cross.push({ id, out: a });
				}
			}

			// The contour runs from an "out" crossing to an "in" crossing,
			// inside on its right.
			if (cross.length === 2) {
				const [ a, b ] = cross[ 0 ].out
					? [ cross[ 0 ], cross[ 1 ] ]
					: [ cross[ 1 ], cross[ 0 ] ];

				next.set(a.id, b.id);

				// A corner cell of the padding: the contour turns at the
				// image's corner, not across it.
				if ((i === 0 || i === PW - 2) && (j === 0 || j === PH - 2)) {
					via.set(a.id, { x: i === 0 ? 0 : W, y: j === 0 ? 0 : H });
				}
			} else {
				const centre = (value(i, j)
					+ value(i + 1, j)
					+ value(i + 1, j + 1)
					+ value(i, j + 1)) / 4 > level;

				for (let k = 0; k < 4; k++) {
					if (!cross[ k ].out) {
						continue;
					}

					// Centre inside: the insides join, so pair with the
					// following "in"; else with the preceding one.
					next.set(
						cross[ k ].id,
						cross[ (k + (centre ? 1 : 3)) % 4 ].id
					);
				}
			}
		}
	}

	const loops: Vector[][] = [];
	const seen = new Set<number>();

	for (const start of next.keys()) {
		if (seen.has(start)) {
			continue;
		}

		const loop: Vector[] = [];
		let id = start;

		while (!seen.has(id)) {
			seen.add(id);
			loop.push(point(id));

			const corner = via.get(id);

			if (corner) {
				loop.push(corner);
			}

			const n = next.get(id);

			if (n === undefined) {
				break;
			}

			id = n;
		}

		// Drop repeated points (crossings exactly on a sample).
		const clean = loop.filter((p, k) => {
			const q = loop[ (k + loop.length - 1) % loop.length ];

			return p.x !== q.x || p.y !== q.y;
		});

		if (clean.length >= 3) {
			loops.push(clean);
		}
	}

	return loops;
}
