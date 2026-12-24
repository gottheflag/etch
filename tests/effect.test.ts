/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	contourFill,
	crossHatch,
	dots,
	extrude,
	hatch,
	longShadow,
	lowPoly,
	multiOutline,
	puckerBloat,
	repeatGrid,
	repeatMirror,
	repeatRadial,
	roughen,
	scallop,
	scatter,
	shatter,
	spiralFill,
	splitRadial,
	splitRings,
	splitStripes,
	stipple,
	zigZag
} from "../src/effect/index.js";
import {
	area,
	bounds,
	containsPoint,
	pathLength,
	validatePath
} from "../src/geometry/index.js";
import { subtract, unite } from "../src/pathfinder/index.js";
import { circlePath, rectPath, starPath } from "../src/shape/index.js";
import { createRandom } from "../src/math/random.js";
import { Effect, Path } from "../src/index.js";
import type { CurvePath } from "../src/geometry/index.js";

const circle = circlePath(50, 50, 40);
const square = rectPath({ x: 0, y: 0, width: 100, height: 100 });
const star = starPath(60, 60, 55, 25, 5);
const ring = subtract(circlePath(60, 60, 50), [ circlePath(60, 60, 20) ]);

const sum = (pieces: Array<{ path: CurvePath }>) => pieces.reduce(
	(s, p) => s + area(p.path),
	0
);

const close = (a: number, b: number, eps = 1e-6) => assert.ok(
	Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)),
	`${a} ≉ ${b}`
);

test("random: seeded, reproducible, in [0, 1)", () => {
	const a = createRandom(7);
	const b = createRandom(7);
	const values = Array.from({ length: 1000 }, () => a());

	assert.deepEqual(
		values.slice(0, 10),
		Array.from({ length: 10 }, () => b())
	);
	assert.ok(values.every(v => v >= 0 && v < 1));
	assert.notEqual(createRandom(8)(), createRandom(7)());
});

test("split effects: pieces fill the shape exactly without gaps", () => {
	for (const shape of [ circle, star, ring ]) {
		const total = area(shape);

		close(sum(splitRadial(shape, { count: 7 })), total);
		close(sum(splitRings(shape, { count: 4 })), total);
		close(
			sum(splitRings(shape, { mode: "contour", count: 3 })),
			total,
			1e-4
		);
		close(sum(splitStripes(shape, { count: 5, angle: 33 })), total);
		close(
			sum(splitStripes(shape, { width: 7, angle: -60, offset: 2 })),
			total
		);
		close(sum(shatter(shape, { count: 15, seed: 3 })), total);
		close(sum(lowPoly(shape, { count: 25, seed: 4 })), total);
	}
});

test("split effects: gaps remove material, pieces stay inside", () => {
	const total = area(circle);

	for (const pieces of [
		splitRadial(circle, { count: 6, gap: 4 }),
		splitRings(circle, { count: 4, gap: 2 }),
		splitStripes(circle, { count: 5, gap: 3 }),
		shatter(circle, { count: 20, gap: 2 }),
		lowPoly(circle, { count: 30, gap: 1 })
	]) {
		assert.ok(pieces.length > 0);
		assert.ok(sum(pieces) < total * 0.98);
		assert.equal(
			area(subtract(pieces.flatMap(p => p.path), [ circle ])),
			0
		);
	}

	// Equal slices of a circle around its centre.
	const slices = splitRadial(circle, { count: 6, gap: 4 });

	assert.equal(slices.length, 6);
	slices.forEach(s => close(area(s.path), area(slices[ 0 ].path)));
});

test("split effects: metadata, seeds and argument checks", () => {
	const radial = splitRadial(circle, { count: 4, startAngle: 0 });

	assert.deepEqual(
		radial.map(p => [ p.startAngle, p.endAngle ]),
		[ [ 0, 90 ], [ 90, 180 ], [ 180, 270 ], [ 270, 360 ] ]
	);

	const rings = splitRings(circle, { width: 10 });

	assert.deepEqual(rings.map(r => r.index), [ 0, 1, 2, 3 ]);
	close(area(rings[ 0 ].path), Math.PI * 10.01 ** 2, 1e-2);

	const stripes = splitStripes(square, { count: 4 });

	assert.deepEqual(
		stripes.map(s => [ s.from, s.to ]),
		[ [ 0, 25 ], [ 25, 50 ], [ 50, 75 ], [ 75, 100 ] ]
	);
	assert.deepEqual(shatter(star, { seed: 9 }), shatter(star, { seed: 9 }));
	assert.notDeepEqual(
		shatter(star, { seed: 9 }),
		shatter(star, { seed: 10 })
	);
	assert.deepEqual(lowPoly(star, { seed: 2 }), lowPoly(star, { seed: 2 }));

	const sites = [ { x: 25, y: 50 }, { x: 75, y: 50 } ];
	const halves = shatter(square, { sites });

	assert.equal(halves.length, 2);
	close(area(halves[ 0 ].path), 5000);
	assert.deepEqual(halves.map(h => h.site), sites);

	assert.throws(() => splitRadial(circle, { count: 0 }), RangeError);
	assert.throws(() => splitRings(circle, { width: -1 }), RangeError);
	assert.throws(
		() => splitStripes(circle, { count: 3, gap: 100 }),
		RangeError
	);
	assert.throws(() => shatter(circle, { gap: -1 }), RangeError);
	assert.deepEqual(splitRadial("", { count: 3 }), []);
});

test("zigZag: ridges on alternating sides, corners kept", () => {
	const zz = zigZag(square, { size: 5, ridges: 1 });

	assert.equal(zz[ 0 ].curves.length, 8);
	assert.equal(validatePath(zz).length, 0);

	// Points alternate inside and outside the square.
	const pts = zz[ 0 ].curves.map(c => c.p0);
	const inside = pts.map(p => containsPoint(square, p));

	assert.ok(inside.every((v, i) => v !== inside[ (i + 1) % inside.length ]));

	// An even count on closed contours, whatever the ridges.
	for (const ridges of [ 0, 1, 2, 3, 4 ]) {
		assert.equal(zigZag(star, { ridges })[ 0 ].curves.length % 2, 0);
	}

	const wave = zigZag(
		"M0 0 L100 0",
		{ size: 4, ridges: 4, points: "smooth" }
	);

	assert.equal(wave[ 0 ].curves.length, 5);
	assert.ok(wave[ 0 ].curves.every(c => !c.line));
	assert.equal(bounds(wave)!.height, 8);
	assert.throws(() => zigZag(square, { ridges: 1.5 }), RangeError);
});

test("roughen: seeded, moves stay within size", () => {
	const a = roughen(circle, { size: 3, seed: 4 });

	assert.deepEqual(a, roughen(circle, { size: 3, seed: 4 }));
	assert.notDeepEqual(a, roughen(circle, { size: 3, seed: 5 }));

	for (const c of a[ 0 ].curves) {
		const d = Math.hypot(c.p0.x - 50, c.p0.y - 50);

		assert.ok(d > 40 - 3 * Math.SQRT2 - 1e-9
			&& d < 40 + 3 * Math.SQRT2 + 1e-9);
	}

	const smooth = roughen(square, { size: 1, points: "smooth", detail: 20 });

	assert.equal(smooth[ 0 ].curves.length, 80);
	assert.equal(validatePath(smooth).length, 0);
	assert.throws(() => roughen(square, { detail: 0 }), RangeError);
});

test("puckerBloat: anchors stay, handles move about the centre", () => {
	const bloated = puckerBloat(square, { amount: 0.5 });

	assert.deepEqual(
		bloated[ 0 ].curves.map(c => c.p0),
		square[ 0 ].curves.map(c => c.p0)
	);
	assert.ok(area(bloated) > area(square));
	assert.ok(area(puckerBloat(square, { amount: -0.5 })) < area(square));
	assert.deepEqual(
		puckerBloat(
			circle,
			{ amount: 0 }
		).map(c => c.curves.map(x => [ x.p1, x.p2 ])),
		circle.map(c => c.curves.map(x => [ x.p1, x.p2 ]))
	);
});

test("scallop: exact arcs, joints exact, inward arcs trimmed at tips", () => {
	const sc = scallop(circle, { count: 8 });

	assert.equal(validatePath(sc).length, 0);
	assert.ok(sc[ 0 ].curves.every(c => c.arc));
	assert.ok(area(sc) > area(circle));

	const inward = scallop(star, { width: 14, direction: "in", depth: 0.6 });

	assert.equal(validatePath(inward).length, 0);
	assert.ok(area(inward) < area(star));

	// Half circles on a straight line: area of each is π r² / 2.
	const half = scallop("M0 0 L100 0", { count: 4 });

	close(
		Math.abs(area(half.map(c => ({ ...c, closed: true })))),
		(4 * Math.PI * 12.5 ** 2) / 2,
		1e-6
	);
	assert.throws(() => scallop(circle, { depth: 2 }), RangeError);
});

test("hatch: lines clipped to the shape, total length ≈ area / spacing", () => {
	const lines = hatch(circle, { spacing: 2, angle: 0 });

	assert.equal(lines.length, 39);
	assert.ok(lines.every(c => !c.closed));
	close(pathLength(lines), area(circle) / 2, 0.01);

	for (const c of lines) {
		assert.ok(containsPoint(circlePath(50, 50, 40.001), c.start));
	}

	// Holes are skipped.
	const holed = hatch(ring, { spacing: 5, angle: 90 });

	assert.ok(holed.some(c => c.start.y < 40)
		&& holed.some(c => c.start.y > 80));
	assert.equal(
		crossHatch(circle, { spacing: 4 }).length,
		hatch(circle, { spacing: 4, angle: 45 }).length + hatch(
			circle,
			{ spacing: 4, angle: -45 }
		).length
	);
	assert.throws(() => hatch(circle, { spacing: 0 }), RangeError);
});

test("contourFill and spiralFill", () => {
	const rings = contourFill(circle, { spacing: 5 });

	assert.equal(rings.length, 7);
	close(
		pathLength(rings),
		2 * Math.PI * (35 + 30 + 25 + 20 + 15 + 10 + 5),
		1e-6
	);
	assert.equal(
		contourFill(circle, { spacing: 5, outline: true, limit: 2 }).length,
		3
	);

	const spiral = spiralFill(circle, { spacing: 4 });

	close(pathLength(spiral), area(circle) / 4, 0.02);
	assert.ok(spiral.every(c => !c.closed));
});

test("stipple: Poisson spacing, inside the shape, density thins", () => {
	const pts = stipple(circle, { spacing: 4, seed: 2 });

	assert.ok(pts.length > 150);
	assert.ok(pts.every(p => containsPoint(circle, p)));

	for (let i = 0; i < pts.length; i++) {
		for (let j = i + 1; j < pts.length; j++) {
			assert.ok(Math.hypot(
				pts[ i ].x - pts[ j ].x,
				pts[ i ].y - pts[ j ].y
			) >= 4 - 1e-9);
		}
	}

	assert.deepEqual(pts, stipple(circle, { spacing: 4, seed: 2 }));
	assert.ok(stipple(
		circle,
		{ spacing: 4, seed: 2, density: () => 0.3 }
	).length < pts.length * 0.5);
	assert.equal(dots(pts.slice(0, 3), 1).length, 3);
});

test("longShadow and extrude: exact swept areas", () => {
	// A circle swept by L: π r² + 2 r L; the shadow alone is 2 r L.
	close(area(longShadow(circle, { length: 100 })), 2 * 40 * 100);
	close(
		area(longShadow(circle, { length: 100, withShape: true })),
		Math.PI * 1600 + 8000
	);

	// A square swept at 30°: its width across the direction times L.
	close(
		area(longShadow(square, { length: 50, angle: 30 })),
		100 * (Math.sin(Math.PI / 6) + Math.cos(Math.PI / 6)) * 50
	);

	const e = extrude(circle, { depth: 30 })!;

	close(area(e.body), 2 * 40 * 30);
	close(area(e.back), area(circle));
	assert.ok(e.sides.length > 0);
	// Walls may overlap (painting order decides), together they are the body.
	close(area(unite(e.sides)), area(e.body), 1e-6);
	assert.equal(extrude("", { depth: 3 }), null);
});

test("multiOutline: exact rings outside and inside", () => {
	const out = multiOutline(circle, { count: 3, width: 2, gap: 2 });

	assert.deepEqual(
		out.map(r => [ r.from, r.to ]),
		[ [ 2, 4 ], [ 6, 8 ], [ 10, 12 ] ]
	);
	out.forEach(r => close(
		area(r.path),
		Math.PI * ((40 + r.to) ** 2 - (40 + r.from) ** 2)
	));

	const inside = multiOutline(circle, { count: 2, side: "inside" });

	inside.forEach(r => close(
		area(inside[ 0 ].path) > 0 ? area(r.path) : 0,
		Math.PI * ((40 - r.from) ** 2 - (40 - r.to) ** 2)
	));
	assert.equal(
		multiOutline(
			circlePath(0, 0, 3),
			{ count: 5, side: "inside", width: 1, gap: 1 }
		).length,
		1
	);
});

test("repeat: radial, grid, mirror and scatter transforms", () => {
	const tile = rectPath({ x: 40, y: 0, width: 20, height: 10 });
	const radial = repeatRadial(tile, { count: 4, center: { x: 50, y: 50 } });

	assert.deepEqual(radial.map(c => bounds(c.path)), [
		{ x: 40, y: 0, width: 20, height: 10 },
		{ x: 90, y: 40, width: 10, height: 20 },
		{ x: 40, y: 90, width: 20, height: 10 },
		{ x: 0, y: 40, width: 10, height: 20 }
	].map(b => bounds(rectPath(b))));

	const grid = repeatGrid(
		tile,
		{ rows: 2, columns: 3, gap: 5, shift: { x: 10 } }
	);

	assert.equal(grid.length, 6);
	assert.deepEqual(
		bounds(grid[ 4 ].path),
		{ x: 75, y: 15, width: 20, height: 10 }
	);
	assert.deepEqual([ grid[ 4 ].row, grid[ 4 ].column ], [ 1, 1 ]);

	const [ a, b ] = repeatMirror(tile);

	assert.deepEqual(a.path, tile);
	assert.deepEqual(bounds(b.path), { x: 60, y: 0, width: 20, height: 10 });
	assert.ok(b.matrix.a < 0);

	const along = scatter(
		circlePath(0, 0, 1),
		{ count: 4, along: "M0 0 L100 0" }
	);

	along.forEach((c, i) => close(bounds(c.path)!.x + 1, 12.5 + 25 * i));

	const inside = scatter(
		circlePath(0, 0, 1),
		{ count: 30, inside: square, scale: [ 0.5, 2 ], seed: 2 }
	);

	assert.equal(inside.length, 30);
	assert.ok(inside.every(c => containsPoint(
		square,
		{ x: c.matrix.e, y: c.matrix.f }
	)));
	assert.deepEqual(
		inside,
		scatter(
			circlePath(0, 0, 1),
			{ count: 30, inside: square, scale: [ 0.5, 2 ], seed: 2 }
		)
	);
	assert.throws(() => scatter(tile, { count: 3 }), RangeError);
});

test("Effect namespace returns Path objects with metadata", () => {
	const shape = Path.fromCurves(circle);
	const slices = Effect.splitRadial(shape, { count: 3 });

	assert.ok(slices[ 0 ].path instanceof Path);
	assert.equal(slices[ 0 ].startAngle, -90);
	assert.ok(Effect.zigZag(shape) instanceof Path);
	assert.ok(Effect.hatch(shape, { spacing: 5 }) instanceof Path);
	assert.ok(Effect.extrude(
		shape,
		{ depth: 5 }
	)!.sides.every(s => s instanceof Path));
	assert.ok(Effect.repeatGrid(
		shape,
		{ rows: 1, columns: 2 }
	)[ 1 ].path instanceof Path);
	assert.equal(
		Effect.dots(
			Effect.stipple(shape, { spacing: 10 }),
			1
		).contours.length > 0,
		true
	);
});
