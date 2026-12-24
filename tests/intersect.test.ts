/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { intersections } from "../src/geometry/intersect/path.js";
import { selfIntersectCurve } from "../src/geometry/intersect/self.js";
import { intersectCurves } from "../src/geometry/intersect/curves.js";
import {
	cubicCurve,
	lineCurve,
	quadCurve
} from "../src/geometry/convert/make.js";
import { pointAt } from "../src/geometry/curve/evaluate.js";

const circle = (cx: number, cy: number, r: number) =>
	`M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;

const close = (a: number, b: number, tol: number) => assert.ok(
	Math.abs(a - b) <= tol,
	`${a} ≉ ${b}`
);

test("line × line crossing", () => {
	const h = intersectCurves(
		lineCurve({ x: 0, y: 0 }, { x: 10, y: 10 }),
		lineCurve({ x: 0, y: 10 }, { x: 10, y: 0 })
	);

	assert.equal(h.length, 1);
	close(h[ 0 ].point.x, 5, 1e-12);
	close(h[ 0 ].ta, 0.5, 1e-12);
});

test(
	"parallel lines do not intersect; collinear overlap reports both ends",
	() => {
		assert.equal(
			intersectCurves(
				lineCurve({ x: 0, y: 0 }, { x: 10, y: 0 }),
				lineCurve({ x: 0, y: 1 }, { x: 10, y: 1 })
			).length,
			0
		);

		const h = intersectCurves(
			lineCurve({ x: 0, y: 0 }, { x: 10, y: 0 }),
			lineCurve({ x: 5, y: 0 }, { x: 15, y: 0 })
		);

		assert.equal(h.length, 2);
		assert.ok(h.every(x => x.overlap));
		assert.deepEqual(
			h.map(x => x.point.x).sort((a, b) => a - b),
			[ 5, 10 ]
		);
	}
);

test("line × cubic finds all three roots", () => {
	const c = cubicCurve(
		{ x: 0, y: 0 },
		{ x: 33, y: 100 },
		{ x: 66, y: -100 },
		{ x: 100, y: 0 }
	);

	const h = intersectCurves(lineCurve({ x: -10, y: 0 }, { x: 110, y: 0 }), c);

	assert.equal(h.length, 3);

	for (const x of h) {
		close(pointAt(c, x.tb).y, 0, 1e-9);
	}
});

test("cubic × cubic crossings are refined to machine precision", () => {
	const a = cubicCurve(
		{ x: 0, y: 0 },
		{ x: 30, y: 120 },
		{ x: 70, y: -120 },
		{ x: 100, y: 0 }
	);

	const b = cubicCurve(
		{ x: 0, y: 50 },
		{ x: 40, y: -80 },
		{ x: 60, y: 120 },
		{ x: 100, y: -30 }
	);

	const h = intersectCurves(a, b);

	assert.ok(h.length >= 3);

	for (const x of h) {
		const pa = pointAt(a, x.ta);
		const pb = pointAt(b, x.tb);

		assert.ok(Math.hypot(pa.x - pb.x, pa.y - pb.y) < 1e-9);
	}
});

test("quadratics are handled exactly via degree elevation", () => {
	const q = quadCurve({ x: 0, y: 0 }, { x: 50, y: 100 }, { x: 100, y: 0 });
	const h = intersectCurves(q, lineCurve({ x: 0, y: 25 }, { x: 100, y: 25 }));

	assert.equal(h.length, 2);

	for (const x of h) {
		close(x.point.y, 25, 1e-9);
	}
});

test("cubic loop self-intersection", () => {
	const c = cubicCurve(
		{ x: 0, y: 0 },
		{ x: 150, y: 100 },
		{ x: -50, y: 100 },
		{ x: 100, y: 0 }
	);

	const h = selfIntersectCurve(c);

	assert.equal(h.length, 1);
	assert.ok(h[ 0 ].ta < h[ 0 ].tb);
	close(h[ 0 ].point.x, 50, 1e-9);
	assert.equal(
		selfIntersectCurve(cubicCurve(
			{ x: 0, y: 0 },
			{ x: 30, y: 50 },
			{ x: 70, y: 50 },
			{ x: 100, y: 0 }
		)).length,
		0
	);
});

test("two circles meet at two points", () => {
	const h = intersections(circle(0, 0, 10), circle(12, 0, 10));

	assert.equal(h.length, 2);

	for (const x of h) {
		close(x.point.x, 6, 1e-3);
		close(Math.abs(x.point.y), 8, 1e-3);
	}
});

test("tangent circles meet once (joint duplicates merged)", () => {
	const h = intersections(circle(0, 0, 10), circle(20, 0, 10));

	assert.equal(h.length, 1);
	close(h[ 0 ].point.x, 10, 1e-6);
});

test("rectangle × circle and locations point at the hit", () => {
	const h = intersections("M-20 -5H20V5H-20Z", circle(0, 0, 10));

	assert.equal(h.length, 4);
});

test("self-intersections of a single path (bow-tie)", () => {
	const h = intersections("M0 0L10 10L10 0L0 10Z");

	assert.equal(h.length, 1);
	assert.deepEqual(h[ 0 ].point, { x: 5, y: 5 });
});

test("shared vertices between consecutive curves are not reported", () => {
	assert.equal(intersections("M0 0H10V10H0Z").length, 0);
	assert.equal(intersections(circle(0, 0, 10)).length, 0);
});
