/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

// Repeating operations must not accumulate error (roadmap §9).

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	area,
	deviation,
	toCurvePath,
	toPathData
} from "../src/geometry/index.js";
import { subtract, unite, intersect } from "../src/pathfinder/index.js";
import { rotation, transformPath } from "../src/transform/index.js";
import { normalizePath, simplify } from "../src/edit/index.js";
import { ellipsePath, starPath } from "../src/shape/index.js";

const glyph = "M20 90C20 40 40 10 60 10S100 40 100 90H80C80 60 70 30 60 30S40 60 40 90Z";

test("360 rotations by 1° come back to the start", () => {
	// Kept as curves between steps (path data strings round every step, by
	// design).
	let p = toCurvePath(glyph);

	for (let i = 0; i < 360; i++) {
		p = transformPath(p, rotation(1, { x: 60, y: 50 }));
	}

	assert.ok(
		deviation(p, glyph).max < 1e-9,
		`drift ${deviation(p, glyph).max}`
	);
});

test("boolean operations are idempotent when repeated", () => {
	const a = starPath(50, 50, 45, 20, 7);
	const b = ellipsePath(60, 55, 30);
	const u = unite([ a, b ]);
	let r = u;

	for (let i = 0; i < 10; i++) {
		r = unite([ r, b ]);
	}

	assert.ok(deviation(r, u).max < 1e-9);
	assert.equal(Math.abs(area(r) - area(u)) < 1e-9 * Math.abs(area(u)), true);

	const s = subtract(a, b);
	let t = s;

	for (let i = 0; i < 10; i++) {
		t = subtract(t, b);
	}

	assert.ok(deviation(t, s).max < 1e-9);

	let k = intersect([ a, b ]);
	const first = k;

	for (let i = 0; i < 10; i++) {
		k = intersect([ k, a, b ]);
	}

	assert.ok(deviation(k, first).max < 1e-9);
});

test("a shape moved away and back keeps its geometry", () => {
	let p = toCurvePath(glyph);

	for (let i = 0; i < 50; i++) {
		p = transformPath(p, { a: 1, b: 0, c: 0, d: 1, e: 1e6 + i, f: -3e5 });
		p = transformPath(p, { a: 1, b: 0, c: 0, d: 1, e: -1e6 - i, f: 3e5 });
	}

	assert.ok(deviation(p, glyph).max < 1e-6);
});

test("simplify and normalize settle after one pass", () => {
	const once = simplify(glyph, { tolerance: 0.5 });

	assert.equal(
		toPathData(simplify(
			simplify(once, { tolerance: 0.5 }),
			{ tolerance: 0.5 }
		)),
		toPathData(once)
	);

	const n = normalizePath("M0 0L10 0L20 0L20 10L0 10Z");

	assert.equal(toPathData(normalizePath(n)), toPathData(n));
});
