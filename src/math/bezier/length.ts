/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { d1, at } from "./evaluate.js";
import type { Cubic } from "./types.js";

import { dist, len } from "../vector.js";

const GL_X = [
	-0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
	0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363
];

const GL_W = [
	0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620,
	0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763
];

function gauss(c: Cubic, a: number, b: number): number {
	const h = (b - a) / 2;
	const m = (a + b) / 2;
	let s = 0;

	for (let i = 0; i < 8; i++) {
		s += GL_W[ i ] * len(d1(c, m + h * GL_X[ i ]));
	}

	return s * h;
}

/** Arc length of `c` on `[a, b]` (adaptive Gauss–Legendre, ~1e-10 relative). */
export function arcLength(c: Cubic, a = 0, b = 1, depth = 0): number {
	if (c.line) {
		return dist(at(c, a), at(c, b));
	}

	const whole = gauss(c, a, b);
	const m = (a + b) / 2;
	const halves = gauss(c, a, m) + gauss(c, m, b);

	if (depth >= 12
		|| Math.abs(whole - halves) <= 1e-10 * Math.max(halves, 1e-9)) {
		return halves;
	}

	return arcLength(c, a, m, depth + 1) + arcLength(c, m, b, depth + 1);
}

/** Parameter at which the arc length from `t = 0` equals `s` (clamped). */
export function paramAtLength(
	c: Cubic,
	s: number,
	total = arcLength(c)
): number {
	if (s <= 0) {
		return 0;
	}

	if (s >= total) {
		return 1;
	}

	if (c.line) {
		return s / total;
	}

	let lo = 0;
	let hi = 1;
	let t = s / total;

	for (let i = 0; i < 40; i++) {
		const l = arcLength(c, 0, t);
		const err = l - s;

		if (Math.abs(err) <= 1e-10 * Math.max(total, 1)) {
			break;
		}

		if (err > 0) {
			hi = t;
		} else {
			lo = t;
		}

		const speed = len(d1(c, t));
		let next = speed > 0 ? t - err / speed : (lo + hi) / 2;

		if (!(next > lo && next < hi)) {
			next = (lo + hi) / 2;
		}

		t = next;
	}

	return t;
}
