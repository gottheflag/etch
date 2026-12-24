/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { SVG, type Warning } from "../src/index.js";
import { convertShape } from "../src/svg/index.js";
import { distance, distanceSq, normalize, round } from "../src/math/index.js";
import {
	expandSegments,
	segmentsToContours,
	segmentsToAST,
	serializePath,
	tokenizePath
} from "../src/path/index.js";

test("round: decimal-exact halves (regression: round(1.005, 2) was 1)", () => {
	assert.equal(round(1.005, 2), 1.01);
	assert.equal(round(1.004, 2), 1);
	assert.equal(round(-1.005, 2), -1.01);
	assert.equal(round(0.1 + 0.2, 1), 0.3);
	assert.equal(round(1234.5678, 0), 1235);
	assert.equal(round(1234.5678, -2), 1200);
	assert.equal(round(1e21, 2), 1e21);
	assert.equal(round(1.23e-7, 9), 1.23e-7);
	assert.ok(Object.is(round(-0.0001, 2), 0));
	assert.ok(Number.isNaN(round(NaN, 2)));
	assert.equal(round(Infinity, 2), Infinity);
});

test("distance is Euclidean, distanceSq is squared", () => {
	assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
	assert.equal(distanceSq({ x: 0, y: 0 }, { x: 3, y: 4 }), 25);
});

test("normalize: zero vector stays zero (never NaN)", () => {
	assert.deepEqual(normalize({ x: 0, y: 0 }), { x: 0, y: 0 });

	const n = normalize({ x: 3, y: 4 });

	assert.ok(Math.abs(n.x - 0.6) < 1e-15 && Math.abs(n.y - 0.8) < 1e-15);
});

test(
	"tokenizePath: stops on garbage instead of looping forever (regression)",
	() => {
		const warnings: Warning[] = [];
		const segs = tokenizePath("M0 0 L x 10", warnings);

		assert.deepEqual(
			segs,
			[ { command: "M", values: [ 0, 0 ] }, { command: "L", values: [] } ]
		);
		assert.ok(warnings.some(w => w.code === "MALFORMED_DRAW"));
	}
);

test("tokenizePath: compact number syntax and arc flags", () => {
	assert.deepEqual(tokenizePath("M.5-.5l1e1.5"), [
		{ command: "M", values: [ 0.5, -0.5 ] },
		{ command: "l", values: [ 10, 0.5 ] }
	]);
	assert.deepEqual(
		tokenizePath("a5 5 0 1010 10")[ 0 ].values,
		[ 5, 5, 0, 1, 0, 10, 10 ]
	);
});

test("expandSegments: repeated pairs after M become L", () => {
	assert.deepEqual(expandSegments(tokenizePath("M0 0 10 10 20 0")), [
		{ command: "M", values: [ 0, 0 ] },
		{ command: "L", values: [ 10, 10 ] },
		{ command: "L", values: [ 20, 0 ] }
	]);
});

test(
	"segmentsToContours: drawing after Z starts a new subpath at the last start (regression)",
	() => {
		const contours = segmentsToContours(expandSegments(tokenizePath("M10 10 L20 10 Z L10 20")));

		assert.equal(contours.length, 2);
		assert.equal(contours[ 0 ].closed, true);
		assert.equal(contours[ 1 ].closed, false);
		assert.deepEqual(
			contours[ 1 ].points.map(p => [ p.x, p.y ]),
			[ [ 10, 10 ], [ 10, 20 ] ]
		);
	}
);

test("segmentsToContours: `on` alias always mirrors `onCurve`", () => {
	const contours = segmentsToContours(expandSegments(tokenizePath("M0 0 C1 1 2 1 3 0 Q4 1 5 0 A2 2 0 0 1 9 0")));

	for (const p of contours[ 0 ].points) {
		assert.equal(p.on, p.onCurve);
	}

	assert.ok(contours[ 0 ].points.some(p => !p.onCurve));
});

test("segmentsToContours: relative and smooth commands", () => {
	const [ c ] = segmentsToContours(expandSegments(tokenizePath("M0 0 c10 0 10 10 0 10 s-10 10 0 20 q5 5 10 0 t10 0")));
	const xy = c.points.map(p => [ p.x, p.y ]);

	// S reflects the previous second control point (10, 10) around (0, 10) →
	// (-10, 10).
	assert.deepEqual(xy.slice(4, 7), [ [ -10, 10 ], [ -10, 20 ], [ 0, 30 ] ]);
	// T reflects the previous quadratic control (5, 35) around (10, 30) → (15,
	// 25).
	assert.deepEqual(xy.slice(-2), [ [ 15, 25 ], [ 20, 30 ] ]);
});

test("SVG.extract: viewBox, shapes and precision", () => {
	const result = SVG.extract(
		`<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="10"/><circle cx="12" cy="18" r="3"/></svg>`,
		{ precision: 3 }
	);

	assert.deepEqual(result.viewBox, { x: 0, y: 0, width: 24, height: 24 });
	assert.equal(result.contours.length, 2);
	assert.equal(result.warnings.length, 0);

	for (const contour of result.contours) {
		for (const p of contour.points) {
			assert.equal(round(p.x, 3), p.x);
		}
	}
});

test("SVG.extract: warns when there is nothing to draw", () => {
	const result = SVG.extract(`<svg viewBox="0 0 10 10"><g/></svg>`);

	assert.ok(result.warnings.some(w => w.code === "NO_PATHS"));
});

test("convertShape: rect and line to path data", () => {
	const attrs = (o: Record<string, string>) => Object.entries(o).map(([ name, value ]) => ({
		name,
		value,
		offset: -1
	}));

	const rect = convertShape(
		"rect",
		attrs({ x: "1", y: "2", width: "3", height: "4" })
	);

	assert.ok(rect && rect.startsWith("M"));

	const contours = segmentsToContours(expandSegments(tokenizePath(rect!)));
	const xs = contours[ 0 ].points.map(p => p.x);
	const ys = contours[ 0 ].points.map(p => p.y);

	assert.deepEqual(
		[ Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys) ],
		[ 1, 4, 2, 6 ]
	);
	assert.ok(convertShape(
		"line",
		attrs({ x1: "0", y1: "0", x2: "5", y2: "5" })
	));
});

test("path AST round-trips through serializePath", () => {
	const d = "M0 0L10 0H20V10C1 2 3 4 5 6S7 8 9 10Q1 1 2 2T3 3A5 5 0 1 0 9 9Z";

	assert.equal(
		serializePath(segmentsToAST(expandSegments(tokenizePath(d)))),
		d
	);
});
