/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { fitCurve } from "../edit/fit/curve.js";
import type { CurvePath } from "../geometry/types.js";
import type { Vector } from "../types.js";
import { moveEnd } from "./fit.js";
import { distanceTransform } from "./image/distance.js";
import { maskOf } from "./image/threshold.js";
import type { Field, ImageInput } from "./types.js";
import type { CenterlineOptions } from "./options.js";
import { fieldFor } from "./field.js";
import { skeletonChains } from "./skeleton.js";
import { thin } from "./thin.js";
import type { Centerlines } from "./types.js";

/** Bilinear field value at a point (pixel centres at half-integers). */
function sample(f: Field, x: number, y: number): number {
	const fx = x - 0.5;
	const fy = y - 0.5;
	const i = Math.floor(fx);
	const j = Math.floor(fy);
	const u = fx - i;
	const v = fy - j;

	const at = (a: number, b: number) => (a < 0 || b < 0 || a >= f.width || b >= f.height
		? 0
		: f.data[ b * f.width + a ]);

	return (at(i, j) * (1 - u) + at(
		i + 1,
		j
	) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(
		i + 1,
		j + 1
	) * u) * v;
}

/**
 * The midpoint between the level crossings on both sides of `p` along `n`, and
 * their distance (`p` and `NaN` when an edge is not found within `reach`).
 */
function centred(
	f: Field,
	level: number,
	p: Vector,
	n: Vector,
	reach: number
): { point: Vector; width: number } {
	const edge = (dir: number): number | null => {
		let prev = sample(f, p.x, p.y);

		for (let s = 0.125; s <= reach; s += 0.125) {
			const v = sample(f, p.x + n.x * s * dir, p.y + n.y * s * dir);

			if (prev > level && v <= level) {
				return s - 0.125 + (0.125 * (prev - level)) / (prev - v);
			}

			prev = v;
		}

		return null;
	};

	const a = edge(1);
	const b = edge(-1);

	if (a === null || b === null) {
		return {
			point: p,
			width: NaN
		};
	}

	const shift = (a - b) / 2;

	return {
		point: { x: p.x + n.x * shift, y: p.y + n.y * shift },
		width: a + b
	};
}

/**
 * Trace the centre lines of strokes (line art, handwriting, plans): the
 * ink is thinned to a one-pixel skeleton, short side branches are pruned,
 * each skeleton point is centred between the stroke's edges (sub-pixel),
 * and each chain between ends and junctions is fitted with curves.
 * Junctions are shared exactly by the chains that meet there.
 */
export function traceCenterlines(
	img: ImageInput,
	options: CenterlineOptions = {}
): Centerlines {
	const { field, level } = fieldFor(img, options);
	const W = img.width;
	const H = img.height;
	const mask = maskOf(field, level);

	// Drop speckles before thinning (they would become dots or short lines).
	removeSmallComponents(mask, W, H, options.minArea ?? 4);

	const dist = distanceTransform(mask, W, H);
	const skel = thin(mask, W, H, dist);
	let all = 0;
	let count = 0;

	for (let i = 0; i < skel.length; i++) {
		if (skel[ i ]) {
			all += dist[ i ];
			count++;
		}
	}

	// Rough width (for the pruning default): a stroke w pixels wide has its
	// centre about (w + 1) / 2 from the background.
	const rough = count ? Math.max(1, 2 * (all / count) - 1) : 0;
	const prune = options.prune ?? 2 * rough;
	let chains = skeletonChains(skel, W, H);

	for (let pass = 0; pass < 4; pass++) {
		let removed = false;

		for (const ch of chains) {
			if (ch.closed) {
				continue;
			}

			// A spur: one free end, the other at a junction, and short.
			const freeA = ch.degA === 1;
			const freeB = ch.degB === 1;

			if (freeA !== freeB
				&& (freeA ? ch.degB : ch.degA) >= 3
				&& ch.pixels.length < prune) {
				const keep = freeA
					? ch.pixels[ ch.pixels.length - 1 ]
					: ch.pixels[ 0 ];

				for (const p of ch.pixels) {
					if (p !== keep) {
						skel[ p ] = 0;
					}
				}

				removed = true;
			}
		}

		if (!removed) {
			break;
		}

		chains = skeletonChains(skel, W, H);
	}

	// A junction sits at the centre of the thickest spot around its pixel.
	const junctions = new Map<number, Vector>();

	const junction = (p: number): Vector => {
		const known = junctions.get(p);

		if (known) {
			return known;
		}

		const x0 = p % W;
		const y0 = (p - x0) / W;
		const r = Math.max(1, Math.ceil(dist[ p ]));
		let best = 0;

		for (let y = y0 - r; y <= y0 + r; y++) {
			for (let x = x0 - r; x <= x0 + r; x++) {
				if (x >= 0 && y >= 0 && x < W && y < H) {
					best = Math.max(best, dist[ y * W + x ]);
				}
			}
		}

		let sx = 0;
		let sy = 0;
		let k = 0;

		for (let y = y0 - r; y <= y0 + r; y++) {
			for (let x = x0 - r; x <= x0 + r; x++) {
				if (x >= 0
					&& y >= 0
					&& x < W
					&& y < H
					&& dist[ y * W + x ] >= best - 0.25) {
					sx += x + 0.5;
					sy += y + 0.5;
					k++;
				}
			}
		}

		const j = {
			x: sx / k,
			y: sy / k
		};

		junctions.set(p, j);

		return j;
	};

	const tol = options.tolerance ?? 0.5;
	const path: CurvePath = [];
	const widths: number[] = [];

	for (const ch of chains) {
		if (ch.pixels.length < 2) {
			continue;
		}

		const raw = ch.pixels.map(p => ({
			x: (p % W) + 0.5,
			y: Math.floor(p / W) + 0.5
		}));

		const measured: number[] = [];

		const pts = raw.map((q, k) => {
			if ((k === 0 && ch.degA >= 3)
				|| (k === raw.length - 1 && ch.degB >= 3)) {
				return junction(ch.pixels[ k ]);
			}

			const prev = ch.closed
				? raw[ (k - 3 + raw.length) % raw.length ]
				: raw[ Math.max(0, k - 3) ];
			const next = ch.closed
				? raw[ (k + 3) % raw.length ]
				: raw[ Math.min(raw.length - 1, k + 3) ];

			const tx = next.x - prev.x;
			const ty = next.y - prev.y;
			const l = Math.hypot(tx, ty);

			if (l === 0) {
				return q;
			}

			const c = centred(
				field,
				level,
				q,
				{ x: -ty / l, y: tx / l },
				dist[ ch.pixels[ k ] ] + 2
			);

			if (Number.isFinite(c.width)) {
				measured.push(c.width);
			}

			return c.point;
		});

		const chainWidth = measured.length
			? measured.reduce((s, x) => s + x, 0) / measured.length
			: rough;

		let line = pts;

		if (!ch.closed) {
			// Thinning bends a skeleton's free ends towards a corner of the
			// stroke's tip: drop half a width
			// there, then run the end out to half a width short of the tip (so
			// a round-capped stroke of
			// this width covers the ink again).
			const hw = chainWidth / 2;

			const fix = (list: Vector[]): Vector[] => {
				const end = list[ 0 ];
				let k = 0;

				while (k < list.length - 2
					&& Math.hypot(
						list[ k ].x - end.x,
						list[ k ].y - end.y
					) < hw) {
					k++;
				}

				const rest = list.slice(k);
				const ref = rest[ Math.min(3, rest.length - 1) ];
				const dx = rest[ 0 ].x - ref.x;
				const dy = rest[ 0 ].y - ref.y;
				const l = Math.hypot(dx, dy);

				if (l === 0) {
					return rest;
				}

				const d = {
					x: dx / l,
					y: dy / l
				};

				let s = 0;

				while (s < 3 * hw + 3
					&& sample(
						field,
						rest[ 0 ].x + d.x * (s + 0.25),
						rest[ 0 ].y + d.y * (s + 0.25)
					) > level) {
					s += 0.25;
				}

				const reach = s - hw;

				return reach > 0.25
					? [
						{
							x: rest[ 0 ].x + d.x * reach,
							y: rest[ 0 ].y + d.y * reach
						},
						...rest
					]
					: rest;
			};

			if (ch.degA === 1) {
				line = fix(line);
			}

			if (ch.degB === 1) {
				line = fix(line.slice().reverse()).reverse();
			}
		}

		const c = fitCurve(
			line,
			{
				closed: ch.closed,
				tolerance: tol,
				smoothing: options.smoothing ?? 0.5,
				cornerAngle: options.cornerAngle ?? 60
			}
		);

		if (!c.curves.length) {
			continue;
		}

		// Junction ends stay exactly on the junction, so meeting chains share
		// the point.
		if (!ch.closed && ch.degA >= 3) {
			moveEnd(c.curves[ 0 ], "p0", junction(ch.pixels[ 0 ]));
		}

		if (!ch.closed && ch.degB >= 3) {
			moveEnd(
				c.curves[ c.curves.length - 1 ],
				"p3",
				junction(ch.pixels[ ch.pixels.length - 1 ])
			);
		}

		c.start = c.curves[ 0 ].p0;
		path.push(c);
		widths.push(chainWidth);
	}

	let wsum = 0;
	let lsum = 0;

	path.forEach((c, i) => {
		const l = c.curves.reduce(
			(s, k) => s + Math.hypot(k.p3.x - k.p0.x, k.p3.y - k.p0.y),
			0
		);

		wsum += widths[ i ] * l;
		lsum += l;
	});

	return {
		path,
		widths,
		width: lsum > 0 ? wsum / lsum : rough
	};
}

function removeSmallComponents(
	mask: Uint8Array,
	W: number,
	H: number,
	minArea: number
): void {
	const seen = new Uint8Array(mask.length);

	for (let s = 0; s < mask.length; s++) {
		if (!mask[ s ] || seen[ s ]) {
			continue;
		}

		const comp: number[] = [ s ];

		seen[ s ] = 1;

		for (let k = 0; k < comp.length; k++) {
			const p = comp[ k ];
			const x = p % W;
			const y = (p - x) / W;

			for (let dy = -1; dy <= 1; dy++) {
				for (let dx = -1; dx <= 1; dx++) {
					const nx = x + dx;
					const ny = y + dy;

					if (nx < 0 || ny < 0 || nx >= W || ny >= H) {
						continue;
					}

					const q = ny * W + nx;

					if (mask[ q ] && !seen[ q ]) {
						seen[ q ] = 1;
						comp.push(q);
					}
				}
			}
		}

		if (comp.length < minArea) {
			for (const p of comp) {
				mask[ p ] = 0;
			}
		}
	}
}
