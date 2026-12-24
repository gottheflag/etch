/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { distanceTransform } from "./image/distance.js";

// Neighbour offsets clockwise from north: N, NE, E, SE, S, SW, W, NW.
const DX = [ 0, 1, 1, 1, 0, -1, -1, -1 ];

const DY = [ -1, -1, 0, 1, 1, 1, 0, -1 ];

/**
 * Simple-point table: removing the centre of a 3 × 3 neighbourhood
 * (bit k = neighbour k) changes neither the 8-connected foreground nor the
 * 4-connected background.
 */
const SIMPLE = (() => {
	const t = new Uint8Array(256);

	for (let m = 0; m < 256; m++) {
		const on = (k: number) => (m >> (k & 7)) & 1;
		// Foreground components among the neighbours, 8-connected: ring
		// neighbours touch,
		// and so do two edge cells around a corner cell (N and E, for example).
		let fg = 0;
		const seen = new Uint8Array(8);

		for (let k = 0; k < 8; k++) {
			if (!on(k) || seen[ k ]) {
				continue;
			}

			fg++;

			const stack = [ k ];

			seen[ k ] = 1;

			while (stack.length) {
				const a = stack.pop()!;

				const near = a % 2 === 0
					? [ (a + 1) & 7, (a + 7) & 7, (a + 2) & 7, (a + 6) & 7 ]
					: [ (a + 1) & 7, (a + 7) & 7 ];

				for (const b of near) {
					if (on(b) && !seen[ b ]) {
						seen[ b ] = 1;
						stack.push(b);
					}
				}
			}
		}

		// Background components 4-adjacent to the centre (through N, E, S, W),
		// 4-connected within the ring.
		let bg = 0;
		const seenB = new Uint8Array(8);

		for (const k of [ 0, 2, 4, 6 ]) {
			if (on(k) || seenB[ k ]) {
				continue;
			}

			bg++;

			const stack = [ k ];

			seenB[ k ] = 1;

			while (stack.length) {
				const a = stack.pop()!;

				for (const b of [ (a + 1) & 7, (a + 7) & 7 ]) {
					if (!on(b) && !seenB[ b ]) {
						seenB[ b ] = 1;
						stack.push(b);
					}
				}
			}
		}

		t[ m ] = fg === 1 && bg === 1 ? 1 : 0;
	}

	return t;
})();

/** Two neighbours that touch each other: a line end, not a line middle. */
const END2 = (() => {
	const t = new Uint8Array(256);

	for (let k = 0; k < 8; k++) {
		t[ (1 << k) | (1 << ((k + 1) & 7)) ] = 1;
	}

	return t;
})();

/**
 * Thin a mask to a one-pixel, 8-connected skeleton with the same topology
 * (no part vanishes, no hole opens or closes). One boundary layer is peeled
 * per pass, nearest the background first, removing simple points that are
 * not line ends — so the skeleton stays near the middle of each stroke, also
 * for even widths and diagonals, where parallel thinning (Zhang–Suen) erodes
 * lines away.
 */
export function thin(
	mask: Uint8Array,
	W: number,
	H: number,
	dist: Float32Array = distanceTransform(mask, W, H)
): Uint8Array {
	const img = mask.slice();

	const code = (p: number) => {
		const x = p % W;
		const y = (p - x) / W;
		let m = 0;

		for (let k = 0; k < 8; k++) {
			const nx = x + DX[ k ];
			const ny = y + DY[ k ];

			if (nx >= 0 && ny >= 0 && nx < W && ny < H && img[ ny * W + nx ]) {
				m |= 1 << k;
			}
		}

		return m;
	};

	const bits = (m: number) => {
		let c = 0;

		for (; m; m &= m - 1) {
			c++;
		}

		return c;
	};

	let live: number[] = [];

	for (let i = 0; i < img.length; i++) {
		if (img[ i ]) {
			live.push(i);
		}
	}

	for (let changed = true; changed;) {
		changed = false;

		// The boundary when the pass starts: a 4-neighbour is background.
		const border = live.filter(p => (code(p) & 0b01010101) !== 0b01010101);

		border.sort((a, b) => dist[ a ] - dist[ b ] || a - b);

		for (const p of border) {
			const m = code(p);
			const b = bits(m);

			if (b <= 1 || (b === 2 && END2[ m ]) || !SIMPLE[ m ]) {
				continue;
			}

			img[ p ] = 0;
			changed = true;
		}

		live = live.filter(p => img[ p ]);
	}

	return img;
}
