/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { fitCurve } from "../src/edit/index.js";
import { slice } from "../src/pathfinder/index.js";
import { area, pointAt, tangentAt } from "../src/geometry/index.js";
import type { Curve, CurveContour } from "../src/geometry/index.js";
import type { Vector } from "../src/types.js";
import { rng } from "./helpers/random.js";

const jitter = (r: () => number, amount: number) => (p: Vector): Vector => ({
	x: p.x + (r() * 2 - 1) * amount,
	y: p.y + (r() * 2 - 1) * amount
});

/** Dense samples along a polyline, like mouse events every `step` units. */
function sampleLine(points: Vector[], step: number): Vector[] {
	const out: Vector[] = [ points[ 0 ]! ];

	for (let i = 1; i < points.length; i++) {
		const a = points[ i - 1 ]!;
		const b = points[ i ]!;

		const n = Math.max(
			1,
			Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step)
		);

		for (let k = 1; k <= n; k++) {
			out.push({
				x: a.x + (b.x - a.x) * k / n,
				y: a.y + (b.y - a.y) * k / n
			});
		}
	}

	return out;
}

/** Joints where the tangent direction breaks by more than `degrees`. */
function kinks(c: CurveContour, degrees = 5): Vector[] {
	const out: Vector[] = [];
	const count = c.closed ? c.curves.length : c.curves.length - 1;

	for (let i = 0; i < count; i++) {
		const a = c.curves[ i ]!;
		const b = c.curves[ (i + 1) % c.curves.length ]!;
		const ta = tangentAt(a, 1);
		const tb = tangentAt(b, 0);

		if (Math.acos(Math.max(
			-1,
			Math.min(1, ta.x * tb.x + ta.y * tb.y)
		)) > degrees * Math.PI / 180) {
			out.push(a.p3);
		}
	}

	return out;
}

const maxDistance = (c: CurveContour, f: (p: Vector) => number) =>
	Math.max(...c.curves.flatMap((s: Curve) => Array.from(
		{ length: 21 },
		(_, k) => f(pointAt(s, k / 20))
	)));

test("fit: a straight stroke becomes one exact straight segment", () => {
	const r = rng(1);

	const clean = fitCurve(
		sampleLine(
			[ { x: 0, y: 0 }, { x: 200, y: 40 } ],
			3
		).map(jitter(r, 0.2)),
		{ tolerance: 0.5 }
	);

	assert.equal(clean.curves.length, 1);
	assert.equal(clean.curves[ 0 ]!.line, true);

	// Mouse samples are whole pixels: noise as large as the tolerance.
	// Smoothing handles it.
	for (const [ dx, dy ] of [
		[ 200, 40 ],
		[ 200, 13 ],
		[ 150, 150 ],
		[ 37, 200 ]
	] as const) {
		const pixels = Array.from(
			{ length: 70 },
			(_, k) => ({
				x: Math.round(10.3 + dx * k / 69),
				y: Math.round(7.7 + dy * k / 69)
			})
		);

		const fit = fitCurve(pixels, { tolerance: 0.5, smoothing: 0.5 });

		assert.equal(fit.curves.length, 1, `${dx},${dy}`);
		assert.equal(fit.curves[ 0 ]!.line, true);
		assert.ok(Math.hypot(
			fit.start.x - pixels[ 0 ]!.x,
			fit.start.y - pixels[ 0 ]!.y
		) <= 1);
	}
});

test(
	"fit: a multi-point straight cut keeps every vertex, even at shallow angles",
	() => {
		const vertices = [
			{ x: 0, y: 0 },
			{ x: 100, y: 0 },
			{ x: 180, y: 40 },
			{ x: 260, y: 30 }
		];

		const sparse = fitCurve(vertices, { tolerance: 0.5 });

		assert.equal(sparse.curves.length, 3);
		assert.ok(sparse.curves.every(c => c.line));
		assert.deepEqual(sparse.curves.map(c => c.p3), vertices.slice(1));

		const r = rng(2);

		const dense = fitCurve(
			sampleLine(vertices, 2).map(jitter(r, 0.25)),
			{ tolerance: 0.5, smoothing: 0.3 }
		);

		assert.equal(dense.curves.length, 3, "one straight segment per side");
		assert.ok(dense.curves.every(c => c.line));
		dense.curves.slice(0, 2).forEach((c, i) => assert.ok(Math.hypot(
			c.p3.x - vertices[ i + 1 ]!.x,
			c.p3.y - vertices[ i + 1 ]!.y
		) < 1.5));
	}
);

test("fit: intended sharp corners survive in a noisy freehand stroke", () => {
	const r = rng(3);

	const pts = sampleLine(
		[ { x: 0, y: 100 }, { x: 50, y: 0 }, { x: 100, y: 100 } ],
		2.5
	).map(jitter(r, 0.3));

	const fit = fitCurve(pts, { tolerance: 0.5, smoothing: 0.5 });
	const k = kinks(fit, 20);

	assert.equal(k.length, 1);
	assert.ok(Math.hypot(k[ 0 ]!.x - 50, k[ 0 ]!.y) < 2);
});

test(
	"fit: smoothing removes jitter from a curved stroke without corners or shrinkage",
	() => {
		const r = rng(4);
		const R = 80;

		const samples = Array.from({ length: 160 }, (_, i) => {
			const a = (i / 160) * Math.PI * 1.5;

			return {
				x: R * Math.cos(a),
				y: R * Math.sin(a)
			};
		}).map(jitter(r, 0.6));

		const raw = fitCurve(samples, { tolerance: 0.5 });
		const smooth = fitCurve(samples, { tolerance: 0.5, smoothing: 0.6 });

		assert.equal(kinks(smooth, 10).length, 0, "no spurious corners");
		assert.ok(
			smooth.curves.length < raw.curves.length,
			`${smooth.curves.length} < ${raw.curves.length}`
		);
		assert.ok(smooth.curves.length * 4 < raw.curves.length);

		const off = maxDistance(
			smooth,
			p => Math.abs(Math.hypot(p.x, p.y) - R)
		);

		assert.ok(off < 1, `stays on the circle (max ${off})`);
	}
);

test("fit: closed loops are smooth across the seam, or start at a corner", () => {
	const loop = Array.from(
		{ length: 90 },
		(_, i) => ({
			x: 50 * Math.cos(i / 90 * 2 * Math.PI),
			y: 50 * Math.sin(i / 90 * 2 * Math.PI)
		})
	);

	const circle = fitCurve(loop, { tolerance: 0.1, closed: true });

	assert.equal(kinks(circle, 2).length, 0);
	assert.ok(Math.abs(area([ circle ]) - Math.PI * 2500) < 0.01 * Math.PI * 2500);

	// A "D" shape: two corners, none at the arbitrary first sample.
	const d = [
		...sampleLine([ { x: 0, y: 50 }, { x: 0, y: -50 } ], 2),
		...Array.from(
			{ length: 60 },
			(_, i) => ({
				x: 50 * Math.sin((i + 1) / 61 * Math.PI),
				y: -50 * Math.cos((i + 1) / 61 * Math.PI)
			})
		)
	];

	const shifted = [ ...d.slice(20), ...d.slice(0, 20) ];
	const fit = fitCurve(shifted, { tolerance: 0.2, closed: true });

	assert.equal(kinks(fit, 10).length, 2);
});

test(
	"freehand knife: a fitted noisy blade slices a shape into two exact halves",
	() => {
		const r = rng(5);

		const samples = Array.from(
			{ length: 120 },
			(_, i) => ({
				x: -10 + i,
				y: 50 + 20 * Math.sin(i / 120 * Math.PI * 2)
			})
		).map(jitter(r, 0.4));

		const blade = fitCurve(samples, { tolerance: 0.5, smoothing: 0.5 });
		const pieces = slice("M0 0H100V100H0Z", [ blade ]);

		assert.equal(pieces.length, 2);
		assert.ok(Math.abs(pieces.reduce(
			(s, p) => s + area(p),
			0
		) - 10000) < 1e-6);
	}
);

test("fit: degenerate input", () => {
	assert.equal(fitCurve([]).curves.length, 0);
	assert.equal(fitCurve([ { x: 1, y: 1 }, { x: 1, y: 1 } ]).curves.length, 0);
	assert.equal(
		fitCurve([
			{ x: 0, y: 0 },
			{ x: NaN, y: 1 },
			{ x: 10, y: 0 }
		]).curves.length,
		1
	);
});
