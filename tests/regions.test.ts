/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Edit, Geometry, Pathfinder } from "../src/index.js";
import {
	area,
	containsPoint,
	nearestPoint,
	pointAt,
	toCurvePath,
	toPathData,
	type CurvePath
} from "../src/geometry/index.js";
import {
	divide,
	intersect,
	regionGraph,
	unite,
	type CurveSource
} from "../src/pathfinder/index.js";
import { offsetPath } from "../src/edit/index.js";
import { ellipsePath, rectPath, starPath } from "../src/shape/index.js";
import { randomShape, rng } from "./helpers/random.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

const circles = () => [
	ellipsePath(0, 0, 10),
	ellipsePath(12, 0, 10),
	ellipsePath(6, 9, 10)
];

test(
	"region graph: faces partition the union, share edges and know their neighbours",
	() => {
		const g = regionGraph(circles());

		assert.equal(
			g.faces.length,
			7,
			"three overlapping circles make seven regions"
		);
		close(
			g.faces.reduce((s, f) => s + f.area, 0),
			Math.abs(area(unite(circles()))),
			1e-9
		);

		for (let i = 0; i < g.faces.length; i++) {
			for (let j = i + 1; j < g.faces.length; j++) {
				assert.ok(
					Math.abs(area(intersect([
						g.faces[ i ]!.path,
						g.faces[ j ]!.path
					]))) < 1e-9,
					`faces ${i} and ${j} overlap`
				);
			}
		}

		for (const e of g.edges) {
			if (e.left >= 0 && e.right >= 0) {
				assert.ok(g.faces[ e.left ]!.neighbors.includes(e.right)
					&& g.faces[ e.right ]!.neighbors.includes(e.left));
				assert.ok(g.faces[ e.left ]!.edges.includes(e.id)
					&& g.faces[ e.right ]!.edges.includes(e.id));
			}
		}

		const middle = g.faces.find(f => f.operands.length === 3)!;

		assert.equal(middle.neighbors.length, 3);
		assert.ok(
			middle.path[ 0 ]!.curves.every(c => c.arc),
			"region boundaries keep exact arcs"
		);
	}
);

test(
	"region graph: self-overlapping shapes, holes and cuts through holes",
	() => {
		const self = regionGraph([ "M0 0H20V20H0Z M10 10H30V30H10Z" ]);

		assert.deepEqual(
			self.faces.map(f => Math.round(f.area * 1e6) / 1e6).sort((a, b) => a - b),
			[ 100, 300, 300 ]
		);

		const g = regionGraph([
			"M0 0H100V100H0Z M30 30V70H70V30Z",
			"M50 -10H60V110H50Z"
		]);

		assert.deepEqual(
			g.faces.map(f => [
				f.operands.join(""),
				Math.round(f.area * 1e6) / 1e6
			]).map(x => x.join(":")).sort(),
			[
				"0:3600",
				"0:4200",
				"01:300",
				"01:300",
				"1:100",
				"1:100",
				"1:400"
			].map(x => x).sort()
		);
		close(g.faces.reduce((s, f) => s + f.area, 0), 7800 + 1200, 1e-9);

		const ring = regionGraph([ "M0 0H100V100H0Z M30 30V70H70V30Z" ]);

		assert.equal(ring.faces.length, 1);
		assert.equal(
			ring.faces[ 0 ]!.path.length,
			2,
			"the hole stays a hole of its face"
		);
	}
);

test("edges know which input curve they come from (provenance)", () => {
	const g = regionGraph([ "M0 0H10V10H0Z", "M5 5H15V15H5Z" ]);

	for (const e of g.edges) {
		const input = toCurvePath(e.source.operand === 0
			? "M0 0H10V10H0Z"
			: "M5 5H15V15H5Z")[ e.source.contour ]!;

		const curves = [
			...input.curves,
			{
				p0: input.curves[ input.curves.length - 1 ]!.p3,
				p1: input.start,
				p2: input.start,
				p3: input.start,
				line: true
			}
		];

		const src = curves[ e.source.curve ]!;
		const a = pointAt(src, e.source.t0);
		const b = pointAt(src, e.source.t1);

		close(Math.hypot(a.x - e.curve.p0.x, a.y - e.curve.p0.y), 0, 1e-9);
		close(Math.hypot(b.x - e.curve.p3.x, b.y - e.curve.p3.y), 0, 1e-9);
	}

	let sources: Array<Array<CurveSource | null>> = [];

	const result = Pathfinder.subtract(
		"M0 0H10V10H0Z",
		"M5 5H15V15H5Z",
		{
			provenance: s => {
				sources = s;
			}
		}
	);

	const curves = result.toCurves()[ 0 ]!.curves;

	assert.equal(sources[ 0 ]!.length, curves.length);
	assert.deepEqual(sources[ 0 ]!.map(s => s?.operand), [ 0, 0, 1, 1, 0, 0 ]);
	assert.ok(
		sources[ 0 ]!.filter(s => s?.operand === 1).every(s => s!.reversed),
		"the clip's edges run backwards in the result"
	);

	let pieces: Array<Array<Array<CurveSource | null>>> = [];

	Pathfinder.slice("M0 0H10V10H0Z", "M5 -1V11", {
		provenance: s => {
			pieces = s;
		}
	});
	assert.equal(pieces.length, 2);
	assert.ok(pieces.every(p => p[ 0 ]!.some(s => s?.operand === -1
		&& s.blade === 0)));
});

test("Shape Builder: hit testing, merging and deleting regions", () => {
	const r = Pathfinder.regions(circles());
	const center = r.faceAt({ x: 6, y: 2 });

	assert.deepEqual(r.faces[ center ]!.operands, [ 0, 1, 2 ]);
	assert.equal(r.faceAt({ x: 100, y: 100 }), -1);

	close(
		Geometry.area(r.merge(r.faces.map(f => f.id))),
		Math.abs(area(unite(circles()))),
		1e-9
	);

	const lens = r.faces.filter(f => f.operands.includes(0)
		&& f.operands.includes(1)).map(f => f.id);

	close(
		Geometry.area(r.merge(lens)),
		Math.abs(area(intersect([ circles()[ 0 ]!, circles()[ 1 ]! ]))),
		1e-9
	);

	const built = r.build({
		merge: [ lens ],
		remove: [ r.faces.find(f => f.operands.join() === "2")!.id ]
	});

	assert.equal(built.length, 1 + (7 - lens.length - 1));
	close(
		built.reduce((s, b) => s + Geometry.area(b.path), 0),
		Math.abs(area(unite(circles()))) - r.faces.find(f => f.operands.join() === "2")!.area,
		1e-9
	);
	assert.equal(built[ 0 ]!.top, 2);
});

test("divide keeps holes, separate regions and exactly shared edges", () => {
	const faces = divide([
		"M0 0H100V100H0Z M30 30V70H70V30Z",
		"M50 -10H60V110H50Z",
		"M200 0H210V10H200Z"
	]);

	close(
		faces.reduce((s, f) => s + area(f.path), 0),
		8400 + 1200 - 600 + 100,
		1e-9
	);
	assert.equal(
		faces.filter(f => f.operands.join() === "0").length,
		2,
		"the ring split in two stays two regions"
	);
	assert.equal(
		faces.filter(f => f.operands.join() === "1").length,
		3,
		"the bar's three separate parts"
	);

	const r = rng(9);

	for (let k = 0; k < 30; k++) {
		const ops = [
			randomShape(r),
			randomShape(r),
			randomShape(r)
		].map(s => ({ path: s.d, fillRule: s.fillRule }));

		const parts = divide(ops);

		close(
			parts.reduce((s, f) => s + area(f.path), 0),
			area(unite(ops)),
			1e-6 * Math.max(1, area(unite(ops))),
			`fuzz ${k}`
		);
	}
});

test(
	"boundaries and nesting classify outer contours, holes and islands",
	() => {
		const d = "M0 0H100V100H0Z M20 20V80H80V20Z M40 40H60V60H40Z M200 0H210V10H200Z";

		assert.deepEqual(
			Geometry.nesting(d).map(n => [ n.parent, n.depth, n.role ]),
			[
				[ -1, 0, "outer" ],
				[ 0, 1, "hole" ],
				[ 1, 2, "outer" ],
				[ -1, 0, "outer" ]
			]
		);
		assert.deepEqual(
			Geometry.nesting("M0 0H100V100H0Z M20 20H80V80H20Z").map(n => n.role),
			[ "outer", "none" ],
			"same direction under nonzero: no hole"
		);
		assert.deepEqual(
			Geometry.nesting(
				"M0 0H100V100H0Z M20 20H80V80H20Z",
				"evenodd"
			).map(n => n.role),
			[ "outer", "hole" ]
		);

		const b = Pathfinder.boundaries(d);

		assert.deepEqual(
			b.map(x => [ x.area, x.holes.length ]),
			[ [ 6400, 1 ], [ 400, 0 ], [ 100, 0 ] ]
		);
		assert.equal(
			Pathfinder.boundaries("M0 0L10 10L10 0L0 10Z").length,
			2,
			"a bow-tie is two regions"
		);
	}
);

test("offset is exact for lines and arcs, follows topology changes", () => {
	const sq = "M0 0H100V100H0Z";

	close(
		area(offsetPath(sq, 10, { join: "round" })),
		14000 + Math.PI * 100,
		1e-9
	);
	assert.equal(
		toPathData(offsetPath(
			sq,
			10,
			{ join: "round" }
		)).match(/A10 10/g)?.length,
		4,
		"round corners are true arcs"
	);
	close(area(offsetPath(sq, 10, { join: "bevel" })), 14200, 1e-9);
	close(
		area(offsetPath(sq, 10, { join: "miter", miterLimit: 1.2 })),
		14200,
		1e-9,
		"beyond the miter limit: bevel"
	);
	assert.equal(
		toPathData(offsetPath(ellipsePath(0, 0, 20), 5)),
		toPathData(ellipsePath(0, 0, 25))
	);
	assert.equal(
		toPathData(offsetPath(ellipsePath(0, 0, 20), -5)),
		toPathData(ellipsePath(0, 0, 15))
	);
	assert.equal(
		toPathData(offsetPath(
			rectPath({ x: 0, y: 0, width: 50, height: 30, radius: 5 }),
			3,
			{ join: "round" }
		)),
		toPathData(rectPath({ x: -3, y: -3, width: 56, height: 36, radius: 8 }))
	);

	assert.equal(
		offsetPath(sq, -60).length,
		0,
		"insetting past the middle leaves nothing"
	);

	const dumbbell = "M0 0H40V40H0Z M40 15H80V25H40Z M80 0H120V40H80Z";

	assert.equal(
		offsetPath(dumbbell, -6).length,
		2,
		"the inset splits the shape in two"
	);
	close(area(offsetPath(dumbbell, -6)), 2 * 28 * 28, 1e-9);

	const ring = "M0 0H100V100H0Z M45 45V55H55V45Z";

	assert.equal(
		offsetPath(ring, 6).length,
		1,
		"the outset closes the small hole"
	);
});

test(
	"offset of curves stays within tolerance of the true offset distance",
	() => {
		const shape = "M0 0C50 -40 100 40 150 0V60C100 100 50 20 0 60Z";

		for (const d of [ 5, -5 ]) {
			const out = offsetPath(shape, d, { join: "round" });
			const outline = toCurvePath(shape);
			let worst = 0;

			for (const c of out.flatMap(k => k.curves)) {
				for (let t = 0; t <= 1; t += 0.125) {
					const p = pointAt(c, t);

					worst = Math.max(
						worst,
						Math.abs(nearestPoint(
							outline,
							p
						)!.distance - Math.abs(d))
					);
				}
			}

			assert.ok(
				worst <= Math.abs(d) / 200 + 1e-6,
				`d = ${d}: off by ${worst}`
			);

			const probe = {
				x: 75,
				y: 30
			};

			assert.equal(containsPoint(out, probe), true);
		}

		const star = starPath(0, 0, 50, 20, 5);

		assert.ok(area(offsetPath(star, 4)) > Math.abs(area(star))
			&& area(offsetPath(star, -4)) < Math.abs(area(star)));
	}
);
