/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
	area,
	intersections,
	toCurvePath,
	toPathData,
	type CurvePath
} from "../src/geometry/index.js";
import { clean } from "../src/edit/api/cleanup.js";
import { insertAnchor } from "../src/edit/api/anchors.js";
import {
	divide,
	slice,
	subtract,
	unite,
	type PathfinderReport
} from "../src/pathfinder/index.js";
import { Edit as EditNS, Geometry } from "../src/index.js";
import { crossSign, orient2d } from "../src/math/index.js";
import { ellipsePath, rectPath, starPath } from "../src/shape/index.js";
import { transformPath } from "../src/transform/matrix/apply.js";

const kinds = (a: string, b?: string) => intersections(a, b).map(h => h.kind);

const CIRCLE = "M-10 0A10 10 0 1 0 10 0A10 10 0 1 0 -10 0Z";

test(
	"intersections are classified as crossing, tangent, overlap or endpoint",
	() => {
		assert.deepEqual(kinds("M0 0L10 10", "M0 10L10 0"), [ "crossing" ]);
		assert.deepEqual(
			kinds("M0 0H10V10H0Z", "M5 -5V15"),
			[ "crossing", "crossing" ]
		);
		assert.deepEqual(
			kinds("M0 0L10 10L20 20", "M0 20L20 0"),
			[ "crossing" ],
			"crossing exactly at a vertex"
		);
		assert.deepEqual(
			kinds("M0 0L10 10L20 0", "M0 10H20"),
			[ "tangent" ],
			"a vertex touching a line"
		);
		assert.deepEqual(
			kinds(CIRCLE, "M-20 10H20"),
			[ "tangent" ],
			"a line tangent to a circle"
		);
		assert.deepEqual(
			kinds(CIRCLE, "M-20 9.99H20"),
			[ "crossing", "crossing" ]
		);
		assert.deepEqual(
			kinds(CIRCLE, "M10 0A10 10 0 1 0 30 0A10 10 0 1 0 10 0Z"),
			[ "tangent" ],
			"circles touching from outside"
		);
		assert.deepEqual(
			kinds("M0 0H10V10H0Z", "M10 10H20V20H10Z"),
			[ "tangent" ],
			"squares touching at a corner"
		);
		assert.deepEqual(kinds("M0 0H10", "M5 0V10"), [ "endpoint" ]);
		assert.deepEqual(kinds("M0 0H10", "M5 0H20"), [ "overlap", "overlap" ]);
		assert.deepEqual(
			kinds("M0 0L10 10L10 0L0 10Z"),
			[ "crossing" ],
			"self-crossing bow-tie"
		);
		assert.deepEqual(
			kinds("M0 0H10V10H0Z", "M-5 5H5"),
			[ "crossing" ],
			"crossing the implicit closing segment"
		);
	}
);

test("rect minus ellipse: minimal output with the exact area", () => {
	const rect = rectPath({ x: 0, y: 0, width: 100, height: 60 });
	const ellipse = ellipsePath(100, 30, 40, 20);
	const out = subtract(rect, ellipse);

	assert.equal(out.length, 1);
	assert.equal(
		out[ 0 ]!.curves.length,
		7,
		"4 straight sides (two shortened) + 2 elliptic arcs + closing edge, no extra anchors"
	);
	assert.equal(out[ 0 ]!.curves.filter(c => !c.line).length, 2);
	assert.ok(Math.abs(area(out) - (6000 - Math.abs(area(ellipse)) / 2)) < 1e-9);
});

test("results do not depend on scale or distance from the origin", () => {
	const shapes = (): CurvePath[] => [
		rectPath({ x: 0, y: 0, width: 100, height: 60 }),
		ellipsePath(100, 30, 40, 20),
		starPath(50, 30, 40, 15, 5)
	];

	const blade: CurvePath = [
		{
			start: { x: -10, y: -10 },
			closed: false,
			curves: [
				{
					p0: { x: -10, y: -10 },
					p1: { x: 30, y: 30 },
					p2: { x: 70, y: 30 },
					p3: { x: 110, y: 70 }
				}
			]
		}
	];

	const measure = (s: number, o: number) => {
		const m = {
			a: s,
			b: 0,
			c: 0,
			d: s,
			e: o,
			f: -o
		};

		const back = (p: CurvePath) => transformPath(
			p,
			{ a: 1 / s, b: 0, c: 0, d: 1 / s, e: -o / s, f: o / s }
		);

		const [ r, e, st ] = shapes().map(p => transformPath(p, m));
		const u = unite([ r!, e!, st! ]);

		return {
			unite: area(back(u)),
			subtract: area(back(subtract(
				r!,
				[ e!, st! ]
			))),
			anchors: u.reduce(
				(n, c) => n + c.curves.length,
				0
			),
			slice: slice(
				r!,
				transformPath(blade, m)
			).map(p => area(back(p))).sort(),
			faces: divide([
				r!,
				e!,
				st!
			]).length
		};
	};

	const reference = measure(1, 0);

	for (const [ s, o ] of [
		[ 1, 1e6 ],
		[ 1, 1e8 ],
		[ 1e-3, 1e3 ],
		[ 1e5, 1e9 ],
		[ 1e-6, 1 ]
	] as const) {
		const got = measure(s, o);
		const label = `scale ${s}, offset ${o}`;

		assert.ok(
			Math.abs(got.unite - reference.unite) < 1e-6 * reference.unite,
			`${label}: unite ${got.unite}`
		);
		assert.ok(
			Math.abs(got.subtract - reference.subtract) < 1e-6 * reference.subtract,
			`${label}: subtract ${got.subtract}`
		);
		assert.equal(got.anchors, reference.anchors, label);
		assert.equal(got.faces, reference.faces, label);
		assert.equal(got.slice.length, reference.slice.length, label);
		got.slice.forEach((a, i) => assert.ok(
			Math.abs(a - reference.slice[ i ]!) < 1e-6 * 6000,
			label
		));
	}
});

test("area is accurate far from the origin", () => {
	const far = `M100000000 100000000h100.25v60.5h-100.25z`;

	assert.ok(Math.abs(area(far) - 100.25 * 60.5) < 1e-6);
	assert.equal(
		toPathData(unite([ far, "M100000050 100000000h100v60.5h-100z" ])),
		"M100000000 100000000L100000150 100000000L100000150 100000060.5L100000000 100000060.5Z"
	);
});

test(
	"Edit.clean is lossless: joins split curves and collinear lines, drops degenerate pieces",
	() => {
		const wave = "M0 0C20 -30 40 30 60 0";

		const split = insertAnchor(
			insertAnchor(wave, { contour: 0, curve: 0, t: 0.3 }),
			{ contour: 0, curve: 1, t: 0.6 }
		);

		assert.equal(split.toCurves()[ 0 ]!.curves.length, 3);

		const joined = clean(split).toCurves()[ 0 ]!.curves;

		assert.equal(joined.length, 1);

		const original = toCurvePath(wave)[ 0 ]!.curves[ 0 ]!;

		for (const k of [ "p0", "p1", "p2", "p3" ] as const) {
			assert.ok(
				Math.hypot(
					joined[ 0 ]![ k ].x - original[ k ].x,
					joined[ 0 ]![ k ].y - original[ k ].y
				) < 1e-9,
				k
			);
		}

		assert.equal(clean("M0 0H5H10V10").toString(), "M0 0L10 0L10 10");
		assert.equal(clean("M0 0L0 0L10 0").toString(), "M0 0L10 0");
		assert.equal(clean("M0 0C3 0 6 0 10 0").toString(), "M0 0L10 0");
		assert.equal(
			clean("M0 0C20 0 -10 0 10 0").toCurves()[ 0 ]!.curves[ 0 ]!.line,
			undefined,
			"a cubic that overshoots its chord stays a cubic"
		);
		assert.equal(
			clean("M0 0H10H0").toString(),
			"M0 0L10 0L0 0",
			"lines doubling back are kept"
		);
		assert.equal(
			clean("M5 0H10V10H0V0Z").toString(),
			"M0 0L10 0L10 10L0 10Z",
			"joined across the start of a closed contour"
		);
		assert.equal(
			clean("M3 3ZM0 0H10V10Z").toCurves().length,
			1,
			"empty contours are dropped"
		);

		const circle = ellipsePath(0, 0, 10, 10);

		assert.equal(
			clean(circle).toCurves()[ 0 ]!.curves.length,
			4,
			"different arcs are not joined"
		);
		assert.ok(Math.abs(area(clean(circle).toCurves()) - area(circle)) < 1e-12);
	}
);

test("Pathfinder reports how confidently each result was resolved", () => {
	const reports: PathfinderReport[] = [];

	unite(
		[ "M0 0H10V10H0Z", "M5 5H15V15H5Z" ],
		{ report: r => reports.push(r) }
	);
	slice("M0 0H10V10H0Z", "M5 -1V11", { report: r => reports.push(r) });
	assert.equal(reports.length, 2);

	for (const r of reports) {
		assert.equal(r.exact, true);
		assert.equal(r.unlinked, 0);
		assert.equal(r.ambiguousSides, 0);
		assert.ok(r.tolerance > 0 && r.vertices > 0 && r.pieces > 0);
	}

	assert.ok(reports[ 0 ]!.maxSnap < 1e-12);
});

test("validate finds problems; repair fixes them under a fixed policy", () => {
	const L = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
		p0: a,
		p1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 },
		p2: {
			x: a.x + 2 * (b.x - a.x) / 3,
			y: a.y + 2 * (b.y - a.y) / 3
		},
		p3: b,
		line: true
	});

	const broken: CurvePath = [
		{
			start: { x: 0, y: 0 },
			closed: true,
			curves: [
				L({ x: 0, y: 0 }, { x: 10, y: 0 }), L(
					{ x: 10, y: 0 },
					{ x: 10, y: 0 }
				), L(
					{ x: 10, y: 1e-12 },
					{ x: 10, y: 10 }
				),
				L(
					{ x: 10, y: 10 },
					{ x: NaN, y: 5 }
				), L(
					{ x: 5, y: 12 },
					{ x: 0, y: 10 }
				), L({ x: 0, y: 10 }, { x: 0, y: 0 })
			]
		},
		{ start: { x: 50, y: 50 }, closed: false, curves: [] },
		{
			start: { x: 0, y: 20 },
			closed: true,
			curves: [
				L({ x: 0, y: 20 }, { x: 10, y: 20 }),
				L({ x: 10, y: 20 }, { x: 0, y: 20 })
			]
		}
	];

	assert.deepEqual(
		Geometry.validate(broken).map(i => i.kind),
		[ "zero-length", "gap", "non-finite", "empty-contour", "zero-area" ]
	);

	const fixed = EditNS.repair(broken);

	assert.equal(
		fixed.path.toString(),
		"M0 0L10 0L10 10L5 12L0 10ZM0 20L10 20Z"
	);
	assert.deepEqual(
		fixed.fixes.map(f => `${f.kind}:${f.fix}`),
		[
			"zero-length:removed",
			"gap:snapped",
			"non-finite:removed",
			"gap:bridged",
			"empty-contour:removed"
		]
	);
	assert.deepEqual(
		Geometry.validate(fixed.path).map(i => i.kind),
		[ "zero-area" ],
		"zero-area contours are valid SVG and kept"
	);

	assert.deepEqual(
		Geometry.validate("M0 0L10 10L10 0L0 10Z").map(i => i.kind),
		[ "self-intersection" ]
	);
	assert.deepEqual(Geometry.validate("M0 0H10V10H0Z"), []);
	assert.deepEqual(EditNS.repair("M0 0H10V10H0Z").fixes, []);
});

test("orientation predicates are exact", () => {
	const a = {
		x: 12,
		y: 12
	};

	const b = {
		x: 24,
		y: 24
	};

	let wrong = 0;

	for (let i = 0; i < 64; i++) {
		for (let j = 0; j < 64; j++) {
			const c = {
				x: 0.5 + i * 2 ** -53,
				y: 0.5 + j * 2 ** -53
			};

			if (orient2d(a, b, c) !== Math.sign(j - i)) {
				wrong++;
			}
		}
	}

	assert.equal(wrong, 0);
	assert.equal(crossSign({ x: 1e-300, y: 1 }, { x: 1e-300, y: 1 }), 0);
	assert.equal(crossSign({ x: 1, y: 1 + 2 ** -52 }, { x: 1, y: 1 }), -1);
});
