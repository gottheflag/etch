/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	intersect,
	removeOverlaps,
	slice,
	splitGrid
} from "../src/pathfinder/index.js";
import {
	area,
	bounds,
	containsPoint,
	toCurvePath,
	toPathData,
	type CurvePath,
	type FillRule
} from "../src/geometry/index.js";
import { circle, randomShape, rng } from "./helpers/random.js";

const SQUARE = "M0 0H100V100H0Z";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

/**
 * Invariants every slice must satisfy:
 * - pieces have positive area and add up to the shape's area;
 * - pieces never overlap;
 * - every sampled point inside the shape lies in exactly one piece, and points
 *   outside the shape lie in none.
 */
function checkPartition(
	shape: string,
	fillRule: FillRule,
	pieces: CurvePath[],
	label: string,
	samples = 400
): void {
	const region = removeOverlaps(shape, { fillRule });
	const total = area(region);
	const scale = Math.max(1, Math.abs(total));

	let sum = 0;

	for (const piece of pieces) {
		const a = area(piece);

		assert.ok(a > 0, `${label}: piece with non-positive area ${a}`);
		sum += a;
	}

	close(sum, total, scale * 1e-7, `${label}: areas`);

	for (let i = 0; i < pieces.length; i++) {
		for (let j = i + 1; j < pieces.length; j++) {
			const overlap = Math.abs(area(intersect([
				pieces[ i ]!,
				pieces[ j ]!
			])));

			assert.ok(
				overlap <= scale * 1e-7,
				`${label}: pieces ${i} and ${j} overlap by ${overlap}`
			);
		}
	}

	const box = bounds(region);

	if (!box) {
		return;
	}

	const r = rng(samples);

	for (let k = 0; k < samples; k++) {
		const p: { x: number; y: number } = {
			x: box.x + r() * box.width,
			y: box.y + r() * box.height
		};

		const inShape = containsPoint(region, p);
		const owners = pieces.filter(piece => containsPoint(piece, p)).length;

		// Points closer than this to any edge are ambiguous by construction.
		if (owners !== (inShape ? 1 : 0)) {
			const nearEdge = pieces.some(piece => piece.some(c => c.curves.some(s =>
				Math.min(
					Math.hypot(s.p0.x - p.x, s.p0.y - p.y),
					Math.hypot(s.p3.x - p.x, s.p3.y - p.y)
				) < 1e-6)));

			assert.ok(
				nearEdge,
				`${label}: point (${p.x}, ${p.y}) is in ${owners} pieces, inside shape: ${inShape}`
			);
		}
	}
}

test(
	"slice: one straight blade splits a square into two halves sharing one edge",
	() => {
		const pieces = slice(SQUARE, "M50 -10 V110");

		assert.equal(pieces.length, 2);
		assert.deepEqual(
			pieces.map(p => toPathData(p)).sort(),
			[ "M0 0L50 0L50 100L0 100Z", "M50 0L100 0L100 100L50 100Z" ]
		);
		checkPartition(SQUARE, "nonzero", pieces, "straight");
	}
);

test(
	"slice: neighbouring pieces share identical edge geometry (zero-width cut)",
	() => {
		const blade = "M-10 30 C 40 -20 60 120 110 70";
		const [ a, b ] = slice(SQUARE, blade);
		const curvesOf = (p: CurvePath) => p.flatMap(c => c.curves);

		const key = (
			c: {
				p0: { x: number; y: number };
				p1: { x: number; y: number };
				p2: { x: number; y: number };
				p3: { x: number; y: number };
			}
		) =>
			[ c.p0, c.p1, c.p2, c.p3 ].map(q => `${q.x},${q.y}`).join(" ");

		const reversed = (c: Parameters<typeof key>[ 0 ]) => key({
			p0: c.p3,
			p1: c.p2,
			p2: c.p1,
			p3: c.p0
		});

		const shared = curvesOf(a!).filter(c => curvesOf(b!).some(d => key(d) === reversed(c)));

		assert.ok(
			shared.length >= 1,
			"the cut curve must appear in both pieces, reversed, with identical coordinates"
		);
		checkPartition(SQUARE, "nonzero", [ a!, b! ], "curved");
	}
);

test("slice: several blades, crossing blades and a closed blade", () => {
	checkPartition(
		SQUARE,
		"nonzero",
		slice(SQUARE, [ "M50 -10 V110", "M-10 50 H110" ]),
		"cross"
	);
	assert.equal(slice(SQUARE, [ "M50 -10 V110", "M-10 50 H110" ]).length, 4);

	const grid = [ 20, 40, 60, 80 ].flatMap(v => [
		`M${v} -1 V101`,
		`M-1 ${v} H101`
	]);

	const cells = slice(SQUARE, grid);

	assert.equal(cells.length, 25);
	checkPartition(SQUARE, "nonzero", cells, "grid");

	const island = slice(SQUARE, "M30 30H70V70H30Z");

	assert.equal(island.length, 2);
	checkPartition(SQUARE, "nonzero", island, "closed blade");
});

test("slice: zigzag and self-crossing blades", () => {
	const zigzag = "M-10 10 L20 90 L40 10 L60 90 L80 10 L110 90";

	checkPartition(SQUARE, "nonzero", slice(SQUARE, zigzag), "zigzag");

	// A loop in the blade cuts out the loop's area as its own piece.
	const loop = "M-10 50 C 120 -40, 120 140, 50 50 S -10 -10 110 20";
	const pieces = slice(SQUARE, loop);

	assert.ok(pieces.length >= 3);
	checkPartition(SQUARE, "nonzero", pieces, "self-crossing blade");
});

test("slice: blades that stop inside the shape or miss it leave it whole", () => {
	assert.equal(slice(SQUARE, "M50 -10 V50").length, 1);
	assert.equal(slice(SQUARE, "M200 0 V100").length, 1);
	assert.equal(slice(SQUARE, "M20 20 L80 80").length, 1);
	close(area(slice(SQUARE, "M50 -10 V50")[ 0 ]!), 10000, 1e-9);

	// A dangling branch on a blade that does cut is ignored, not turned into a
	// spike.
	const pieces = slice(SQUARE, [ "M50 -10 V110", "M50 50 H80" ]);

	assert.equal(pieces.length, 2);
	checkPartition(SQUARE, "nonzero", pieces, "dangling branch");
});

test(
	"slice: blades along the outline, through corners and tangent to curves",
	() => {
		assert.equal(
			slice(SQUARE, "M-10 0 H110").length,
			1,
			"a blade on the outline cuts nothing"
		);
		checkPartition(
			SQUARE,
			"nonzero",
			slice(SQUARE, "M-10 -10 L110 110"),
			"diagonal through corners"
		);

		const disc = circle(0, 0, 50);

		assert.equal(
			slice(disc, "M-60 50 H60").length,
			1,
			"a tangent blade cuts nothing"
		);
		checkPartition(
			disc,
			"nonzero",
			slice(disc, "M-60 49.99 H60"),
			"near-tangent blade"
		);
	}
);

test("slice: holes are kept and blades through holes cut only material", () => {
	const ring = "M0 0H100V100H0Z M30 30V70H70V30Z";
	const pieces = slice(ring, "M-10 50 H110");

	assert.equal(pieces.length, 2);
	checkPartition(ring, "nonzero", pieces, "through hole");

	const untouched = slice(ring, "M10 -10 V110");

	assert.equal(untouched.length, 2);
	assert.ok(
		untouched.some(p => p.length === 2),
		"the piece around the hole keeps its hole"
	);
	checkPartition(ring, "nonzero", untouched, "beside hole");

	const donut = `${circle(0, 0, 50)} ${circle(0, 0, 20).replace(/^M/, "M")}`;

	checkPartition(
		donut,
		"evenodd",
		slice(
			{ path: donut, fillRule: "evenodd" },
			[ "M-60 0 H60", "M0 -60 V60" ]
		),
		"evenodd donut"
	);
});

test("slice: repeated cuts keep the total area and stay non-overlapping", () => {
	let pieces = [ toCurvePath(circle(0, 0, 50)) ];

	const blades = [
		"M-60 -20 L60 30",
		"M-10 -60 C 20 0, -30 20, 10 60",
		"M-60 40 L60 -45",
		"M-60 0 H60"
	];

	for (const blade of blades) {
		pieces = pieces.flatMap(piece => slice(piece, blade));
	}

	assert.ok(pieces.length >= 8);
	checkPartition(circle(0, 0, 50), "nonzero", pieces, "repeated");

	// The same cuts in one call give the same pieces (by area).
	const once = slice(circle(0, 0, 50), blades);
	const areas = (list: CurvePath[]) => list.map(p => area(p)).sort((a, b) => a - b);

	assert.equal(once.length, pieces.length);
	areas(once).forEach((a, i) => close(a, areas(pieces)[ i ]!, 1e-6));
});

test("slice: more than 30 operands-worth of blades in one call", () => {
	const blades = Array.from(
		{ length: 40 },
		(_, i) => `M${i * 2.5 + 1} -1 V101`
	);

	const pieces = slice(SQUARE, blades);

	assert.equal(pieces.length, 41);
	checkPartition(SQUARE, "nonzero", pieces, "40 blades", 200);
});

test("slice: fuzz — random shapes cut by random blades", () => {
	const r = rng(20261215);

	const point = (
		box: { x: number; y: number; width: number; height: number },
		pad: number
	) =>
		`${(box.x - pad + r() * (box.width + 2 * pad)).toFixed(3)} ${(box.y - pad + r() * (box.height + 2 * pad)).toFixed(3)}`;

	for (let k = 0; k < 60; k++) {
		const { d, fillRule } = randomShape(r);
		const box = bounds(removeOverlaps(d, { fillRule }));

		if (!box || box.width < 1 || box.height < 1) {
			continue;
		}

		const blades: string[] = [];

		for (let b = 0, n = 1 + Math.floor(r() * 3); b < n; b++) {
			let blade = `M${point(box, 20)}`;

			for (let s = 0, m = 1 + Math.floor(r() * 4); s < m; s++) {
				blade += r() < 0.5
					? ` L${point(box, 20)}`
					: ` C${point(box, 20)} ${point(box, 20)} ${point(box, 20)}`;
			}

			blades.push(blade);
		}

		const pieces = slice({ path: d, fillRule }, blades);

		checkPartition(
			d,
			fillRule,
			pieces,
			`fuzz ${k}: ${d} / ${blades.join(" | ")}`,
			150
		);
	}
});

test("splitGrid: cells share edges exactly without gaps and add up to the shape", () => {
	const ring = "M0 0H100V100H0Z M30 30V70H70V30Z";
	const cells = splitGrid(ring, { rows: 3, columns: 4 });

	assert.equal(cells.length, 12);
	checkPartition(ring, "nonzero", cells.map(c => c.path), "grid ring");
	assert.deepEqual(
		cells.map(c => [ c.row, c.column ]).slice(0, 5),
		[ [ 0, 0 ], [ 0, 1 ], [ 0, 2 ], [ 0, 3 ], [ 1, 0 ] ]
	);

	// Shared vertical edge between (0,0) and (0,1) at x = 25 in both cells.
	const xs = (i: number) => cells[ i ]!.path.flatMap(c => c.curves.map(s => s.p0.x));

	assert.ok(xs(0).includes(25) && xs(1).includes(25));
});

test("splitGrid: holes are kept, empty cells dropped, gaps respected", () => {
	const frame = "M0 0H90V90H0Z M10 10V80H80V10Z";
	const cells = splitGrid(frame, { rows: 3, columns: 3 });

	assert.equal(cells.length, 8, "the middle cell lies in the hole");
	assert.ok(!cells.some(c => c.row === 1 && c.column === 1));

	const holed = splitGrid(
		"M0 0H100V100H0Z M40 40V60H60V40Z",
		{ rows: 1, columns: 1 }
	);

	assert.equal(holed.length, 1);
	assert.equal(holed[ 0 ]!.path.length, 2);
	close(area(holed[ 0 ]!.path), 9600, 1e-9);

	const gapped = splitGrid(
		SQUARE,
		{ rows: 3, columns: 4, gap: { x: 8, y: 4 } }
	);

	assert.equal(gapped.length, 12);
	close(
		gapped.reduce((s, c) => s + area(c.path), 0),
		(100 - 24) * (100 - 8),
		1e-9
	);

	for (const c of gapped) {
		close(area(c.path), (76 / 4) * (92 / 3), 1e-9);
	}
});

test("splitGrid: curved and compound shapes keep their curves", () => {
	const disc = circle(0, 0, 50);
	const cells = splitGrid(disc, { rows: 4, columns: 4, gap: 0 });

	checkPartition(disc, "nonzero", cells.map(c => c.path), "grid disc");
	assert.ok(
		cells.some(c => c.path.some(k => k.curves.some(s => !s.line))),
		"arcs stay cubic curves, not polylines"
	);

	const two = `${circle(0, 0, 10)} ${circle(100, 0, 10)}`;
	const sparse = splitGrid(two, { rows: 1, columns: 5 });

	assert.equal(sparse.length, 2, "cells between the two discs are empty");
});

test("splitGrid: invalid options throw", () => {
	assert.throws(() => splitGrid(SQUARE, { rows: 0, columns: 2 }), RangeError);
	assert.throws(
		() => splitGrid(SQUARE, { rows: 2, columns: 1.5 }),
		RangeError
	);
	assert.throws(
		() => splitGrid(SQUARE, { rows: 2, columns: 2, gap: -1 }),
		RangeError
	);
	assert.throws(
		() => splitGrid(SQUARE, { rows: 2, columns: 2, gap: 100 }),
		RangeError
	);
	assert.deepEqual(splitGrid("", { rows: 2, columns: 2 }), []);
});

test("slice and splitGrid are deterministic", () => {
	const blades = [ "M-10 30 C 40 -20 60 120 110 70", "M50 -10 V110" ];
	const once = slice(circle(50, 50, 50), blades).map(p => toPathData(p));

	assert.deepEqual(
		slice(circle(50, 50, 50), blades).map(p => toPathData(p)),
		once
	);
	assert.deepEqual(
		splitGrid(
			circle(50, 50, 50),
			{ rows: 3, columns: 3 }
		).map(c => toPathData(c.path)),
		splitGrid(
			circle(50, 50, 50),
			{ rows: 3, columns: 3 }
		).map(c => toPathData(c.path))
	);
});
