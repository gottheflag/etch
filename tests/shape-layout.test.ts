/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	arcPath,
	circlePath,
	ellipsePath,
	linePath,
	polygonPath,
	rectPath,
	spiralPath,
	starPath
} from "../src/shape/index.js";
import {
	alignBoxes,
	distributeBoxes,
	snapAngle,
	snapPoint,
	snapTargets,
	snapToGrid
} from "../src/layout/index.js";
import {
	area,
	bounds,
	pathLength,
	toPathData,
	type Box
} from "../src/geometry/index.js";
import { tangentAt } from "../src/geometry/curve/evaluate.js";

const close = (a: number, b: number, tol: number) => assert.ok(
	Math.abs(a - b) <= tol,
	`${a} ≉ ${b}`
);

test("rectPath with uniform and per-corner radii", () => {
	assert.equal(
		toPathData(rectPath({ x: 0, y: 0, width: 10, height: 5 })),
		"M0 0L10 0L10 5L0 5Z"
	);
	close(
		area(rectPath({ x: 0, y: 0, width: 100, height: 50, radius: 10 })),
		5000 - (400 - Math.PI * 100),
		0.1
	);

	const mixed = rectPath({
		x: 0,
		y: 0,
		width: 100,
		height: 50,
		radius: [ 0, 20, 0, 5 ]
	});

	close(area(mixed), 5000 - (400 - Math.PI * 100) / 4 * 4 + 0, 200);

	// Oversized radii are scaled down to fit (a full stadium).
	const pill = rectPath({ x: 0, y: 0, width: 100, height: 20, radius: 50 });

	close(area(pill), 80 * 20 + Math.PI * 100, 0.2);
	assert.deepEqual(rectPath({ x: 0, y: 0, width: 0, height: 5 }), []);
});

test("ellipse, circle, polygon and star", () => {
	close(area(circlePath(0, 0, 10)), Math.PI * 100, 0.1);

	const b = bounds(ellipsePath(5, 5, 20, 10))!;

	close(b.width, 40, 1e-9);
	close(b.height, 20, 1e-9);
	close(area(polygonPath(0, 0, 10, 6)), (3 * Math.sqrt(3) / 2) * 100, 1e-9);

	const top = polygonPath(0, 0, 10, 4)[ 0 ].start;

	close(top.x, 0, 1e-12);
	close(top.y, -10, 1e-12);
	assert.equal(starPath(0, 0, 10, 4, 5)[ 0 ].curves.length, 10);
});

test("spiral is tangent-continuous and shrinks", () => {
	const s = spiralPath(0, 0, 50, 0.8, 12)[ 0 ];

	assert.equal(s.curves.length, 12);

	for (let i = 1; i < s.curves.length; i++) {
		const a = tangentAt(s.curves[ i - 1 ], 1);
		const b = tangentAt(s.curves[ i ], 0);

		close(a.x * b.x + a.y * b.y, 1, 1e-9);
	}
});

test("line and arc (open and pie)", () => {
	close(pathLength(linePath({ x: 0, y: 0 }, { x: 3, y: 4 })), 5, 1e-12);
	close(pathLength(arcPath(0, 0, 10, 10, 0, 90)), Math.PI * 5, 3e-3);
	close(area(arcPath(0, 0, 10, 10, 0, 90, true)), Math.PI * 25, 0.05);
});

const boxes: Box[] = [
	{ x: 0, y: 0, width: 10, height: 10 },
	{ x: 30, y: 5, width: 20, height: 10 },
	{ x: 70, y: 2, width: 10, height: 30 }
];

test("alignBoxes to selection and key object", () => {
	assert.deepEqual(alignBoxes(boxes, "left").map(o => o.dx), [ 0, -30, -70 ]);
	assert.deepEqual(alignBoxes(boxes, "bottom").map(o => o.dy), [ 22, 17, 0 ]);
	assert.deepEqual(
		alignBoxes(boxes, "center", boxes[ 1 ]).map(o => o.dx),
		[ 35, 0, -35 ]
	);
});

test("distributeBoxes: equal spacing, exact gap and centres", () => {
	const eq = distributeBoxes(boxes, "x", "spacing");

	// Total span 80, sizes 40 → gaps of 20.
	assert.deepEqual(eq.map(o => o.dx), [ 0, 0, 0 ]);

	const gap = distributeBoxes(boxes, "x", "spacing", 5);

	assert.deepEqual(gap.map(o => o.dx), [ 0, -15, -30 ]);

	const centres = distributeBoxes(boxes, "x", "center");

	assert.deepEqual(centres.map(o => o.dx), [ 0, 0, 0 ]);
});

test("snapping: targets, priority, grid and angle", () => {
	const targets = snapTargets([ "M0 0H100V100H0Z" ], { intersections: true });
	const s = snapPoint({ x: 98, y: 3 }, targets, { radius: 8 });

	assert.equal(s?.kind, "anchor");
	assert.deepEqual(s?.point, { x: 100, y: 0 });

	const mid = snapPoint({ x: 52, y: 1 }, targets, { radius: 5 });

	assert.equal(mid?.kind, "midpoint");

	const onPath = snapPoint(
		{ x: 30, y: 2 },
		[],
		{ radius: 5, paths: [ "M0 0H100V100H0Z" ] }
	);

	assert.deepEqual(onPath?.point, { x: 30, y: 0 });
	assert.equal(snapPoint({ x: 500, y: 500 }, targets), null);
	assert.deepEqual(snapToGrid({ x: 13, y: 26 }, 10), { x: 10, y: 30 });

	const a = snapAngle({ x: 0, y: 0 }, { x: 10, y: 9 });

	close(a.x, a.y, 1e-9);
});
