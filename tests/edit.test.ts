/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import type { Warning } from "../src/types.js";
import assert from "node:assert/strict";
import {
	composeMatrices,
	composeParts,
	decomposeMatrix,
	formatTransform,
	invertMatrix,
	parseTransform,
	reflection,
	rotation,
	scaling,
	skewing,
	transformPath,
	transformPoint,
	translation
} from "../src/transform/index.js";
import {
	closePath,
	convertAnchor,
	cutAt,
	fitCurve,
	flatten,
	joinContours,
	offsetPath,
	removeAnchor,
	reversePath,
	roundCorners,
	simplify,
	splitAt
} from "../src/edit/index.js";
import {
	area,
	bounds,
	nearestPoint,
	pointAt,
	toCurvePath,
	toPathData
} from "../src/geometry/index.js";

const close = (a: number, b: number, tol: number) => assert.ok(
	Math.abs(a - b) <= tol,
	`${a} ≉ ${b}`
);

const sq = "M0 0H100V100H0Z";
const circle = (r: number) => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`;

test("matrices: compose, invert, decompose round-trip", () => {
	const m = composeMatrices(
		translation(5, 7),
		rotation(30),
		skewing(20),
		scaling(2, -3)
	);

	const back = composeParts(decomposeMatrix(m));

	for (const k of [ "a", "b", "c", "d", "e", "f" ] as const) {
		close(back[ k ], m[ k ], 1e-12);
	}

	const p = transformPoint(
		invertMatrix(m)!,
		transformPoint(m, { x: 3, y: 4 })
	);

	close(p.x, 3, 1e-12);
	close(p.y, 4, 1e-12);
	assert.equal(invertMatrix({ a: 1, b: 2, c: 2, d: 4, e: 0, f: 0 }), null);
});

test("parseTransform follows SVG order and formatTransform round-trips", () => {
	const m = parseTransform("translate(10, 20) rotate(90) scale(2)");
	const p = transformPoint(m, { x: 1, y: 0 });

	close(p.x, 10, 1e-12);
	close(p.y, 22, 1e-12);

	const r = parseTransform("rotate(90 5 5)");
	const q = transformPoint(r, { x: 10, y: 5 });

	close(q.x, 5, 1e-12);
	close(q.y, 10, 1e-12);
	assert.equal(formatTransform(parseTransform("")), "");

	const f = parseTransform(formatTransform(m));

	for (const k of [ "a", "b", "c", "d", "e", "f" ] as const) {
		close(f[ k ], m[ k ], 1e-6);
	}
});

test("parseTransform reports malformed values and stays lenient", () => {
	for (const bad of [ "translate(10) foo", "rotate(1, 2)", "scale()", "matrix(1 0 0 1 0)", "skewX(a)" ]) {
		const warnings: Warning[] = [];

		parseTransform(bad, warnings);
		assert.deepEqual(warnings, [ { code: "INVALID_TRANSFORM", value: bad } ], bad);
	}

	for (const good of [ "", "translate(10, 20) rotate(30 5 5)", "matrix(1,0,0,1,2,3) skewY(10)" ]) {
		const warnings: Warning[] = [];

		parseTransform(good, warnings);
		assert.deepEqual(warnings, [], good);
	}

	// Without a collector the valid parts still apply.
	assert.equal(parseTransform("translate(10) foo").e, 10);
});

test("transformPath is exact on curves", () => {
	const t = transformPath(
		circle(10),
		composeMatrices(translation(50, 50), scaling(2, 1))
	);

	const b = bounds(t)!;

	close(b.x, 30, 1e-6);
	close(b.width, 40, 1e-6);
	close(b.height, 20, 1e-6);
	assert.equal(
		toPathData(transformPath(sq, reflection("x", { x: 50, y: 0 }))),
		"M100 0L0 0L0 100L100 100Z"
	);
});

test("splitAt, cutAt, reverse, close and join", () => {
	assert.equal(
		toPathData(splitAt(sq, { contour: 0, curve: 0, t: 0.25 })),
		"M0 0L25 0L100 0L100 100L0 100Z"
	);

	const pieces = cutAt(
		sq,
		[ { contour: 0, curve: 0, t: 0.5 }, { contour: 0, curve: 2, t: 0.5 } ]
	);

	assert.deepEqual(
		pieces.map(p => toPathData([ p ])),
		[ "M50 0L100 0L100 100L50 100", "M50 100L0 100L0 0L50 0" ]
	);
	assert.equal(
		cutAt("M0 0L10 0L20 0", [ { contour: 0, curve: 1, t: 0 } ]).length,
		2
	);
	assert.equal(toPathData(reversePath(sq)), "M0 0L0 100L100 100L100 0Z");
	assert.equal(toPathData(closePath("M0 0L10 0L10 10")), "M0 0L10 0L10 10Z");

	const j = joinContours(
		toCurvePath("M0 0L10 0")[ 0 ],
		toCurvePath("M20 0L10 0")[ 0 ],
		1e-6
	);

	assert.equal(toPathData([ j ]), "M0 0L10 0L20 0");
});

test("convertAnchor and removeAnchor", () => {
	const smooth = convertAnchor(sq, 0, 1, "symmetric")[ 0 ];
	const h1 = smooth.curves[ 0 ].p2;
	const h2 = smooth.curves[ 1 ].p1;
	const p = smooth.curves[ 1 ].p0;

	close(
		Math.hypot(h1.x - p.x, h1.y - p.y),
		Math.hypot(h2.x - p.x, h2.y - p.y),
		1e-9
	);
	close((h1.x - p.x) * (h2.y - p.y) - (h1.y - p.y) * (h2.x - p.x), 0, 1e-9);

	const corner = convertAnchor(circle(10), 0, 1, "corner")[ 0 ];

	assert.deepEqual(corner.curves[ 1 ].p1, corner.curves[ 1 ].p0);

	const before = toCurvePath(circle(10))[ 0 ].curves.length;
	const removed = removeAnchor(circle(10), 0, 2)[ 0 ];

	assert.equal(removed.curves.length, before - 1);
	close(Math.abs(area([ removed ])), Math.PI * 100, 5);
});

test("flatten, fitCurve and simplify stay within tolerance", () => {
	const poly = flatten(circle(50), 0.05)[ 0 ];

	for (const q of poly.points) {
		close(Math.hypot(q.x, q.y), 50, 0.06);
	}

	const fit = fitCurve(poly.points, { tolerance: 0.1, closed: true });

	assert.ok(fit.curves.length < poly.points.length / 4);

	for (const s of fit.curves) {
		for (let k = 0; k <= 8; k++) {
			const q = pointAt(s, k / 8);

			close(Math.hypot(q.x, q.y), 50, 0.2);
		}
	}

	const d = `M${poly.points.map(q => `${q.x} ${q.y}`).join("L")}Z`;
	const s = simplify(d, { tolerance: 0.2 });

	assert.ok(s[ 0 ].curves.length < 20);

	for (const c of s[ 0 ].curves) {
		for (let k = 0; k <= 10; k++) {
			assert.ok(nearestPoint(d, pointAt(c, k / 10))!.distance <= 0.25);
		}
	}

	// Corners survive simplification.
	assert.equal(
		simplify("M0 0L50 0L100 0L100 100L0 100Z")[ 0 ].curves.length,
		4
	);
});

test("offsetPath grows and shrinks with the requested joins", () => {
	close(area(offsetPath(sq, 10)), 120 * 120, 1e-6);
	close(
		area(offsetPath(sq, 10, { join: "round" })),
		10000 + 4000 + Math.PI * 100,
		0.2
	);
	close(
		area(offsetPath(sq, 10, { join: "bevel" })),
		120 * 120 - 4 * 50,
		1e-6
	);
	close(area(offsetPath(sq, -10)), 6400, 1e-6);
	close(area(offsetPath(circle(20), 5)), Math.PI * 625, 0.5);
	assert.equal(offsetPath(sq, -60).length, 0);
});

test("roundCorners fillets corners with exact radii on lines", () => {
	const r = roundCorners(sq, 10);

	close(area(r), 10000 - (400 - Math.PI * 100), 0.1);
	assert.equal(r[ 0 ].curves.length, 8);

	const some = roundCorners(sq, (_c, i) => (i === 0 ? 20 : 0));

	assert.equal(some[ 0 ].curves.length, 5);
	// A huge radius is limited to half of each side.
	close(area(roundCorners(sq, 1000)), Math.PI * 2500, 5);
});
