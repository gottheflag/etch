/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Coverage } from "./types.js";

/** The empty coverage. */
export const NONE: Coverage = 0n;

/** Coverage of operand `i` alone. */
export const only = (i: number): Coverage => 1n << BigInt(i);

/** Coverage of operands `0 … count - 1`. */
export const all = (count: number): Coverage => (1n << BigInt(count)) - 1n;

/** Whether operand `i` covers the region. */
export const has = (c: Coverage, i: number): boolean => ((c >> BigInt(i)) & 1n) === 1n;

/** The topmost covering operand (highest index), or `-1` when empty. */
export function top(c: Coverage): number {
	return c === 0n ? -1 : c.toString(2).length - 1;
}

/** Number of covering operands. */
export function count(c: Coverage): number {
	let n = 0;

	for (let x = c; x !== 0n; x &= x - 1n) {
		n++;
	}

	return n;
}

/** Indices of the covering operands, in increasing order. */
export function members(c: Coverage): number[] {
	const out: number[] = [];

	for (let x = c, i = 0; x !== 0n; x >>= 1n, i++) {
		if (x & 1n) {
			out.push(i);
		}
	}

	return out;
}
