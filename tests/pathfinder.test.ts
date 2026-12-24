/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	unite,
	intersect,
	subtract,
	exclude,
	removeOverlaps,
	divide,
	trim,
	merge,
	crop,
	outline,
	minusBack
} from "../src/pathfinder/index.js";
import {
	area,
	toPathData,
	WindingIndex,
	intersections,
	nearestPoint,
	type FillRule
} from "../src/geometry/index.js";
import { circle, randomShape, rng, star } from "./helpers/random.js";

const sq = (x: number, y: number, s: number) => `M${x} ${y}H${x + s}V${y + s}H${x}Z`;

const close = (a: number, b: number, tol: number) => assert.ok(
	Math.abs(a - b) <= tol,
	`${a} ≉ ${b}`
);

test("square operations give exact areas and clean outlines", () => {
	const a = sq(0, 0, 10);
	const b = sq(5, 5, 10);

	assert.equal(
		toPathData(unite([ a, b ])),
		"M0 0L10 0L10 5L15 5L15 15L5 15L5 10L0 10Z"
	);
	close(area(unite([ a, b ])), 175, 1e-9);
	close(area(intersect([ a, b ])), 25, 1e-9);
	close(area(subtract(a, b)), 75, 1e-9);
	close(area(exclude([ a, b ])), 150, 1e-9);
	close(area(minusBack([ a, b ])), 75, 1e-9);
});

test("circles: union and lens areas match the analytic values", () => {
	const r = 10;
	const d = 12;
	const lens = 2 * r * r * Math.acos(d / (2 * r)) - (d / 2) * Math.sqrt(4 * r * r - d * d);

	close(area(intersect([ circle(0, 0, r), circle(d, 0, r) ])), lens, 0.02);
	close(
		area(unite([ circle(0, 0, r), circle(d, 0, r) ])),
		2 * Math.PI * r * r - lens,
		0.03
	);
});

test("subtracting a concentric circle makes a ring with a hole", () => {
	const ring = subtract(circle(0, 0, 10), circle(0, 0, 5));

	assert.equal(ring.length, 2);
	close(area(ring), Math.PI * 75, 0.02);
	assert.ok(ring.some(c => c.curves.length > 0));
});

test("disjoint, nested and identical operands", () => {
	close(area(unite([ sq(0, 0, 10), sq(20, 0, 10) ])), 200, 1e-9);
	assert.equal(intersect([ sq(0, 0, 10), sq(20, 0, 10) ]).length, 0);
	close(area(unite([ sq(0, 0, 10), sq(2, 2, 3) ])), 100, 1e-9);
	close(area(subtract(sq(0, 0, 10), sq(2, 2, 3))), 91, 1e-9);
	close(
		area(unite([ circle(0, 0, 10), circle(0, 0, 10) ])),
		Math.abs(area(circle(0, 0, 10))),
		1e-9
	);
	assert.equal(subtract(circle(0, 0, 10), circle(0, 0, 10)).length, 0);
});

test("shared edges and touching corners", () => {
	assert.equal(
		toPathData(unite([ sq(0, 0, 10), sq(10, 0, 10) ])),
		"M0 0L20 0L20 10L0 10Z"
	);

	const corner = unite([ sq(0, 0, 10), sq(10, 10, 10) ]);

	close(area(corner), 200, 1e-9);
	assert.equal(
		corner.length,
		2,
		"regions touching at a point stay separate contours"
	);
});

test("removeOverlaps resolves bow-ties, overlapping contours and evenodd", () => {
	const bow = removeOverlaps("M0 0L10 10L10 0L0 10Z");

	assert.equal(bow.length, 2);
	close(area(bow), 50, 1e-9);

	// A five-point star drawn as one self-crossing path.
	const pentagram = "M50 0L79.4 90.5L2.4 34.5H97.6L20.6 90.5Z";
	const nz = removeOverlaps(pentagram);
	const eo = removeOverlaps(pentagram, { fillRule: "evenodd" });

	assert.ok(area(nz) > area(eo));
	assert.equal(eo.length, 5);
	assert.equal(nz.length, 1);
});

test("divide, trim, merge, crop and outline", () => {
	const a = sq(0, 0, 10);
	const b = sq(5, 5, 10);
	const faces = divide([ a, b ]);

	assert.equal(faces.length, 3);
	assert.deepEqual(
		faces.map(f => f.operands.join()).sort(),
		[ "0", "0,1", "1" ]
	);

	const [ ta, tb ] = trim([ a, b ]);

	close(area(ta), 75, 1e-9);
	close(area(tb), 100, 1e-9);

	const m = merge(
		[ a, b, sq(20, 0, 5) ],
		{ groups: [ "red", "blue", "red" ] }
	);

	assert.equal(m.length, 2);
	close(area(m.find(g => g.key === "red")!.path), 100, 1e-9);

	const [ c0 ] = crop([ a, b ]);

	close(area(c0), 25, 1e-9);
	assert.equal(outline([ a, b ]).length, 12);
});

test("results stay on curves (no flattening)", () => {
	const r = unite([ circle(0, 0, 10), circle(12, 0, 10) ]);
	const curves = r.flatMap(c => c.curves);

	assert.ok(curves.every(c => !c.line));
	assert.ok(curves.length <= 14);
});

type Op = "unite" | "intersect" | "subtract" | "exclude";

const expect: Record<Op, (ins: boolean[]) => boolean> = {
	unite: ins => ins.some(Boolean),
	intersect: ins => ins.every(Boolean),
	subtract: ins => ins[ 0 ] && !ins.slice(1).some(Boolean),
	exclude: ins => ins.filter(Boolean).length % 2 === 1
};

function check(
	seed: number,
	op: Op,
	n: number
): { bad: number; total: number } {
	const r = rng(seed);
	const shapes = Array.from({ length: n }, () => randomShape(r));

	const operands = shapes.map(s => ({
		path: s.d,
		fillRule: s.fillRule as FillRule
	}));

	const result = op === "subtract"
		? subtract(operands[ 0 ], operands.slice(1))
		: op === "unite"
			? unite(operands)
			: op === "intersect" ? intersect(operands) : exclude(operands);

	const idx = shapes.map(s => new WindingIndex(s.d));
	const res = new WindingIndex(result);
	let bad = 0;
	let total = 0;

	for (let y = 0.5; y < 100; y += 2.5) {
		for (let x = 0.5; x < 100; x += 2.5) {
			const p = {
				x: x + r() * 0.5,
				y: y + r() * 0.5
			};

			const want = expect[ op ](idx.map((w, i) => w.contains(
				p,
				shapes[ i ].fillRule
			)));

			const nz = res.contains(p, "nonzero");
			const eo = res.contains(p, "evenodd");

			total++;

			if (nz === want && eo === want) {
				continue;
			}

			// Points right on an outline can go either way.
			const near = Math.min(...shapes.map(s => nearestPoint(s.d, p)?.distance
				?? Infinity));

			if (near < 1e-3) {
				continue;
			}

			bad++;
		}
	}

	return {
		bad,
		total
	};
}

test("fuzz: random shapes × operations agree with the winding oracle", () => {
	let bad = 0;
	let total = 0;
	const ops: Op[] = [ "unite", "intersect", "subtract", "exclude" ];

	for (let seed = 1; seed <= 40; seed++) {
		const res = check(seed, ops[ seed % 4 ], 2 + (seed % 3));

		bad += res.bad;
		total += res.total;
		assert.equal(
			res.bad,
			0,
			`seed ${seed} (${ops[ seed % 4 ]}): ${res.bad} wrong samples`
		);
	}

	assert.ok(total > 50_000);
	assert.equal(bad, 0);
});

test("fuzz: results have no crossings (only touching vertices)", () => {
	for (let seed = 100; seed < 120; seed++) {
		const r = rng(seed);

		const result = unite([
			randomShape(r).d,
			randomShape(r).d,
			star(50, 50, 40, 15, 7)
		]);

		for (const h of intersections(result)) {
			const ta = h.a.t;
			const tb = h.b.t;

			assert.ok(
				(ta === 0 || ta === 1) && (tb === 0 || tb === 1),
				`seed ${seed}: crossing at ${h.point.x},${h.point.y}`
			);
		}
	}
});

test("more than 30 operands: unite, divide, trim and intersect stay exact", () => {
	// 40 overlapping horizontal strips, each 10 high, stepped by 5.
	const strips = Array.from(
		{ length: 40 },
		(_, i) => `M0 ${i * 5}H100V${i * 5 + 10}H0Z`
	);

	close(area(unite(strips)), 100 * 205, 1e-6);
	assert.equal(intersect(strips).length, 0);
	close(
		area(intersect([
			...strips.slice(0, 2),
			...Array(33).fill(sq(0, 5, 5))
		])),
		25,
		1e-9
	);

	const faces = divide(strips);

	assert.equal(faces.length, 41);
	assert.ok(faces.some(f => f.operands.length === 2
		&& f.operands.includes(38)
		&& f.operands.includes(39)));
	close(faces.reduce((s, f) => s + area(f.path), 0), 100 * 205, 1e-6);

	const visible = trim(strips);

	assert.equal(visible.length, 40);
	visible.slice(0, 39).forEach(v => close(area(v), 500, 1e-9));
	close(area(visible[ 39 ]!), 1000, 1e-9);
});
