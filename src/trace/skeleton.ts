/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Chain } from "./types.js";

/**
 * Chains of skeleton pixels between ends and junctions. Diagonal steps
 * count only where no orthogonal path joins the two pixels (m-adjacency),
 * so staircases are not mistaken for junctions.
 */
export function skeletonChains(
	skel: Uint8Array,
	W: number,
	H: number
): Chain[] {
	const on = (x: number, y: number) => x >= 0
		&& y >= 0
		&& x < W
		&& y < H
		&& skel[ y * W + x ] === 1;

	const neighbours = (p: number): number[] => {
		const x = p % W;
		const y = (p - x) / W;
		const out: number[] = [];

		for (const [ dx, dy ] of [ [ 0, -1 ], [ 1, 0 ], [ 0, 1 ], [ -1, 0 ] ]) {
			if (on(x + dx, y + dy)) {
				out.push((y + dy) * W + x + dx);
			}
		}

		for (const [ dx, dy ] of [
			[ 1, -1 ],
			[ 1, 1 ],
			[ -1, 1 ],
			[ -1, -1 ]
		]) {
			if (on(x + dx, y + dy) && !on(x + dx, y) && !on(x, y + dy)) {
				out.push((y + dy) * W + x + dx);
			}
		}

		return out;
	};

	const pixels: number[] = [];

	for (let i = 0; i < skel.length; i++) {
		if (skel[ i ]) {
			pixels.push(i);
		}
	}

	const nb = new Map<number, number[]>();

	for (const p of pixels) {
		nb.set(p, neighbours(p));
	}

	const node = (p: number) => nb.get(p)!.length !== 2;
	const used = new Set<string>();
	const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
	const chains: Chain[] = [];

	const walk = (start: number, first: number): Chain => {
		const out = [ start ];
		let prev = start;
		let cur = first;

		used.add(key(start, first));

		while (true) {
			out.push(cur);

			if (cur === start || node(cur)) {
				break;
			}

			const next = nb.get(cur)!.find(q => q !== prev
				&& !used.has(key(cur, q)));

			if (next === undefined) {
				break;
			}

			used.add(key(cur, next));
			prev = cur;
			cur = next;
		}

		const closed = out.length > 2 && out[ 0 ] === out[ out.length - 1 ];

		if (closed) {
			out.pop();
		}

		return {
			pixels: out,
			closed,
			degA: nb.get(out[ 0 ])!.length,
			degB: nb.get(out[ out.length - 1 ])!.length
		};
	};

	for (const p of pixels) {
		if (!node(p)) {
			continue;
		}

		const list = nb.get(p)!;

		if (list.length === 0) {
			chains.push({ pixels: [ p ], closed: false, degA: 0, degB: 0 });
			continue;
		}

		for (const q of list) {
			if (!used.has(key(p, q))) {
				chains.push(walk(p, q));
			}
		}
	}

	// Loops without any end or junction.
	for (const p of pixels) {
		const list = nb.get(p)!;

		if (node(p) || used.has(key(p, list[ 0 ]))) {
			continue;
		}

		chains.push(walk(p, list[ 0 ]));
	}

	return chains;
}
