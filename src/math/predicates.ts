/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Exact geometric predicates. The sign of the result is always correct:
 * a fast floating-point evaluation is used when its error bound proves the
 * sign, and an exact expansion (sums of non-overlapping doubles, after
 * Shewchuk) otherwise.
 */

import type { Vector } from "../types.js";

const SPLITTER = 134217729; // 2^27 + 1
const EPSILON = 2 ** -53;
const ORIENT_BOUND = (3 + 16 * EPSILON) * EPSILON;

/** `a · b` as an exact sum `[low, high]` (Dekker). */
function twoProduct(a: number, b: number): [ number, number ] {
	const x = a * b;
	let c = SPLITTER * a;
	const ah = c - (c - a);
	const al = a - ah;

	c = SPLITTER * b;

	const bh = c - (c - b);
	const bl = b - bh;
	const y = al * bl - (((x - ah * bh) - al * bh) - ah * bl);

	return [ y, x ];
}

/**
 * Add `b` to the expansion `e` (increasing magnitude, non-overlapping),
 * exactly.
 */
function growExpansion(e: number[], b: number): number[] {
	const out: number[] = [];
	let q = b;

	for (const ei of e) {
		const sum = q + ei;
		const bv = sum - q;
		const err = (q - (sum - bv)) + (ei - bv);

		if (err !== 0) {
			out.push(err);
		}

		q = sum;
	}

	if (q !== 0 || out.length === 0) {
		out.push(q);
	}

	return out;
}

/** Sign of an exact sum of doubles. */
function exactSign(terms: number[]): -1 | 0 | 1 {
	let e: number[] = [ 0 ];

	for (const t of terms) {
		if (t !== 0) {
			e = growExpansion(e, t);
		}
	}

	// The largest component carries the sign.
	for (let i = e.length - 1; i >= 0; i--) {
		if (e[ i ] !== 0) {
			return e[ i ] > 0 ? 1 : -1;
		}
	}

	return 0;
}

/**
 * Orientation of the triangle `a, b, c`: `1` when `c` is to the left of the
 * directed line `a → b` (counter-clockwise in a y-up system), `-1` to the
 * right, `0` when the three points are exactly collinear.
 */
export function orient2d(a: Vector, b: Vector, c: Vector): -1 | 0 | 1 {
	const left = (a.x - c.x) * (b.y - c.y);
	const right = (a.y - c.y) * (b.x - c.x);
	const det = left - right;
	const bound = ORIENT_BOUND * (Math.abs(left) + Math.abs(right));

	if (det > bound) {
		return 1;
	}

	if (-det > bound) {
		return -1;
	}

	// (ax − cx)(by − cy) − (ay − cy)(bx − cx) expanded into exact products.
	const terms: number[] = [];

	for (const [ p, q, s ] of [
		[ a.x, b.y, 1 ], [ a.x, c.y, -1 ], [ c.x, b.y, -1 ],
		[ a.y, b.x, -1 ], [ a.y, c.x, 1 ], [ c.y, b.x, 1 ]
	] as const) {
		const [ lo, hi ] = twoProduct(p, q);

		terms.push(s * lo, s * hi);
	}

	return exactSign(terms);
}

/**
 * Sign of the cross product `u × v` of two direction vectors, exactly:
 * `1` when `v` turns left from `u`, `-1` right, `0` parallel.
 */
export function crossSign(u: Vector, v: Vector): -1 | 0 | 1 {
	const [ l1, h1 ] = twoProduct(u.x, v.y);
	const [ l2, h2 ] = twoProduct(u.y, v.x);

	return exactSign([ l1, h1, -l2, -h2 ]);
}

/** `a − b` as an exact expansion. */
function diff(a: number, b: number): number[] {
	const x = a - b;
	const bv = a - x;
	const av = x + bv;
	const err = (a - av) + (bv - b);

	return err === 0 ? [ x ] : [ err, x ];
}

/** Exact sum of two expansions. */
function sum(e: number[], f: number[]): number[] {
	let out = e.slice();

	for (const x of f) {
		out = growExpansion(out, x);
	}

	return out;
}

/** Exact product of two expansions. */
function product(e: number[], f: number[]): number[] {
	let out: number[] = [ 0 ];

	for (const a of e) {
		for (const b of f) {
			const [ lo, hi ] = twoProduct(a, b);

			out = growExpansion(growExpansion(out, lo), hi);
		}
	}

	return out;
}

const negate = (e: number[]) => e.map(x => -x);
const INCIRCLE_BOUND = (10 + 96 * EPSILON) * EPSILON;

/**
 * Whether `d` lies inside (`1`), on (`0`) or outside (`-1`) the circle
 * through `a`, `b`, `c` (given counter-clockwise in a y-up system, i.e.
 * `orient2d(a, b, c) > 0`; the sign flips for clockwise triangles).
 * Exact: a floating-point filter, then expansion arithmetic.
 */
export function incircle(
	a: Vector,
	b: Vector,
	c: Vector,
	d: Vector
): -1 | 0 | 1 {
	const adx = a.x - d.x;
	const ady = a.y - d.y;
	const bdx = b.x - d.x;
	const bdy = b.y - d.y;
	const cdx = c.x - d.x;
	const cdy = c.y - d.y;
	const alift = adx * adx + ady * ady;
	const blift = bdx * bdx + bdy * bdy;
	const clift = cdx * cdx + cdy * cdy;
	const bc = bdx * cdy - cdx * bdy;
	const ca = cdx * ady - adx * cdy;
	const ab = adx * bdy - bdx * ady;
	const det = alift * bc + blift * ca + clift * ab;

	const permanent = (Math.abs(bdx * cdy) + Math.abs(cdx * bdy)) * alift
		+ (Math.abs(cdx * ady) + Math.abs(adx * cdy)) * blift
		+ (Math.abs(adx * bdy) + Math.abs(bdx * ady)) * clift;

	const bound = INCIRCLE_BOUND * permanent;

	if (det > bound) {
		return 1;
	}

	if (-det > bound) {
		return -1;
	}

	const ex = diff(a.x, d.x);
	const ey = diff(a.y, d.y);
	const fx = diff(b.x, d.x);
	const fy = diff(b.y, d.y);
	const gx = diff(c.x, d.x);
	const gy = diff(c.y, d.y);

	const lift = (x: number[], y: number[]) => sum(
		product(x, x),
		product(y, y)
	);

	const cross = (
		x1: number[],
		y1: number[],
		x2: number[],
		y2: number[]
	) => sum(product(x1, y2), negate(product(x2, y1)));

	const total = sum(
		sum(
			product(lift(ex, ey), cross(fx, fy, gx, gy)),
			product(lift(fx, fy), cross(gx, gy, ex, ey))
		),
		product(lift(gx, gy), cross(ex, ey, fx, fy))
	);

	return exactSign(total);
}
