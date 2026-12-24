/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Geometry, Pathfinder } from "../src/index.js";
import {
	area,
	closestPoints,
	concaveHull,
	convexHull,
	delaunay,
	medialAxis,
	minimumEnclosingCircle,
	orientedBoundingBox,
	signedDistanceField,
	similarity,
	symmetry,
	triangulate,
	voronoi,
	type Triangulation
} from "../src/geometry/index.js";
import { incircle, orient2d } from "../src/math/index.js";
import { ellipsePath, rectPath, starPath } from "../src/shape/index.js";
import { transformPath } from "../src/transform/index.js";
import type { Vector } from "../src/types.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

function random(seed: number) {
	return () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;

		return seed / 2 ** 32;
	};
}

const cloud = (n: number, seed: number, size = 100): Vector[] => {
	const r = random(seed);

	return Array.from({ length: n }, () => ({ x: r() * size, y: r() * size }));
};

const triArea = (t: Triangulation) => t.triangles.reduce((s, [ a, b, c ]) => {
	const A = t.points[ a ];
	const B = t.points[ b ];
	const C = t.points[ c ];

	return s + ((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
}, 0);

const polyArea = (p: Vector[]) => p.reduce((s, q, i) => {
	const r = p[ (i + 1) % p.length ];

	return s + (q.x * r.y - r.x * q.y) / 2;
}, 0);

test("exact incircle predicate", () => {
	const a = {
		x: 0,
		y: 0
	};

	const b = {
		x: 1,
		y: 0
	};

	const c = {
		x: 0,
		y: 1
	};

	assert.equal(incircle(a, b, c, { x: 0.5, y: 0.5 }), 1);
	assert.equal(incircle(a, b, c, { x: 1, y: 1 }), 0);
	assert.equal(incircle(a, b, c, { x: 2, y: 2 }), -1);

	// Points perturbed by one ulp around a cocircular configuration are decided
	// consistently.
	const d = {
		x: 1,
		y: 1 + Number.EPSILON
	};

	const e = {
		x: 1,
		y: 1 - Number.EPSILON
	};

	assert.equal(incircle(a, b, c, d), -1);
	assert.equal(incircle(a, b, c, e), 1);
});

test("convex hull", () => {
	const pts = [
		...cloud(300, 1),
		{ x: 0, y: 0 },
		{ x: 50, y: 0 },
		{ x: 100, y: 0 }
	];

	const hull = convexHull(pts);

	assert.ok(polyArea(hull) > 0, "positive orientation (area() sign)");

	for (let i = 0; i < hull.length; i++) {
		const a = hull[ i ];
		const b = hull[ (i + 1) % hull.length ];

		for (const p of pts) {
			assert.ok(
				orient2d(a, b, p) >= 0,
				"every point inside or on the hull"
			);
		}

		assert.ok(
			orient2d(hull[ (i + hull.length - 1) % hull.length ], a, b) > 0,
			"no collinear vertices"
		);
	}

	assert.equal(convexHull("M0 0H100V100H0Z").length, 4);

	const circle = convexHull(ellipsePath(0, 0, 10));

	close(Math.abs(polyArea(circle)), Math.PI * 100, 0.01 * Math.PI * 100);
	assert.deepEqual(convexHull([ { x: 1, y: 1 } ]), [ { x: 1, y: 1 } ]);
});

test("oriented bounding box and minimum enclosing circle", () => {
	const rect = transformPath(
		rectPath({ x: 0, y: 0, width: 80, height: 20 }),
		{
			a: Math.cos(0.5),
			b: Math.sin(0.5),
			c: -Math.sin(0.5),
			d: Math.cos(0.5),
			e: 7,
			f: 3
		}
	);

	const box = orientedBoundingBox(rect)!;

	close(box.width * box.height, 1600, 1e-6);
	close(Math.max(box.width, box.height), 80, 1e-6);

	const pts = cloud(200, 7);
	const obb = orientedBoundingBox(pts)!;
	const aabb = Geometry.bounds(pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(""))!;

	assert.ok(
		obb.width * obb.height <= aabb.width * aabb.height + 1e-9,
		"never larger than the axis-aligned box"
	);

	const c = minimumEnclosingCircle(pts)!;
	let onBoundary = 0;

	for (const p of pts) {
		const d = Math.hypot(p.x - c.center.x, p.y - c.center.y);

		assert.ok(d <= c.radius * (1 + 1e-9));

		if (d >= c.radius * (1 - 1e-9)) {
			onBoundary++;
		}
	}

	assert.ok(onBoundary >= 2, "the circle is supported by input points");

	const e = minimumEnclosingCircle(ellipsePath(3, 4, 10))!;

	close(e.radius, 10, 1e-9);
	close(e.center.x, 3, 1e-9);
	close(e.center.y, 4, 1e-9);
	assert.equal(minimumEnclosingCircle([]), null);
});

test("delaunay: empty circles, counts, degenerate input", () => {
	const pts = cloud(150, 3);
	const d = delaunay(pts);
	const hull = convexHull(pts).length;

	assert.equal(
		d.triangles.length,
		2 * pts.length - 2 - hull,
		"Euler: 2n − 2 − h triangles"
	);

	for (const [ a, b, c ] of d.triangles) {
		// Triangles have the positive area() orientation; incircle expects
		// orient2d > 0, which is that one.
		assert.ok(orient2d(d.points[ a ], d.points[ b ], d.points[ c ]) > 0);

		for (let k = 0; k < d.points.length; k++) {
			if (k === a || k === b || k === c) {
				continue;
			}

			assert.ok(
				incircle(
					d.points[ a ],
					d.points[ b ],
					d.points[ c ],
					d.points[ k ]
				) <= 0,
				"empty circumcircle"
			);
		}
	}

	const grid: Vector[] = [];

	for (let i = 0; i < 6; i++) {
		for (let j = 0; j < 6; j++) {
			grid.push({ x: i, y: j });
		}
	}

	const g = delaunay(grid);

	assert.equal(
		g.triangles.length,
		50,
		"cocircular grid still triangulated fully"
	);
	close(triArea(g), 25, 1e-12);
	assert.equal(
		delaunay([
			{ x: 0, y: 0 },
			{ x: 1, y: 1 },
			{ x: 2, y: 2 }
		]).triangles.length,
		0,
		"collinear"
	);

	const ring = Array.from(
		{ length: 200 },
		(_, i) => ({
			x: Math.cos((i / 200) * 2 * Math.PI) * 1e3,
			y: Math.sin((i / 200) * 2 * Math.PI) * 1e3
		})
	);

	assert.equal(delaunay(ring).triangles.length, 198, "all cocircular");
	assert.equal(
		delaunay(Array.from(
			{ length: 500 },
			(_, i) => ({ x: i, y: (i % 2) * 1e-6 })
		)).triangles.length,
		498,
		"two nearly coincident rows"
	);

	const big = cloud(5000, 21, 1000);
	const bd = delaunay(big);

	assert.equal(
		bd.triangles.length,
		2 * big.length - 2 - convexHull(big).length,
		"5000 points"
	);

	const far = cloud(300, 4, 1).map(p => ({ x: p.x + 1e8, y: p.y + 1e8 }));

	assert.equal(
		delaunay(far).triangles.length,
		2 * far.length - 2 - convexHull(far).length,
		"far from the origin"
	);
	assert.equal(
		delaunay([
			{ x: 0, y: 0 },
			{ x: 0, y: 0 },
			{ x: 1, y: 0 },
			{ x: 0, y: 1 }
		]).points.length,
		3,
		"duplicates merged"
	);
});

test("voronoi cells tile the bounds and hold their sites", () => {
	const pts = cloud(60, 11);

	const bounds = {
		x: -10,
		y: -10,
		width: 120,
		height: 120
	};

	const cells = voronoi(pts, { bounds });

	assert.equal(cells.length, pts.length);

	let total = 0;

	for (const c of cells) {
		total += Math.abs(polyArea(c.polygon));

		const p = pts[ c.site ];

		for (let i = 0; i < c.polygon.length; i++) {
			assert.ok(
				orient2d(
					c.polygon[ i ],
					c.polygon[ (i + 1) % c.polygon.length ],
					p
				) >= 0,
				"site inside its convex cell"
			);
		}

		// Every cell point is at least as close to its site as to any other
		// site.
		const q = c.polygon[ 0 ];
		const d = Math.hypot(q.x - p.x, q.y - p.y);

		for (const o of pts) {
			assert.ok(Math.hypot(q.x - o.x, q.y - o.y) >= d - 1e-9);
		}
	}

	close(total, 120 * 120, 1e-6);
	assert.equal(
		voronoi(
			[ { x: 0, y: 0 }, { x: 10, y: 0 } ],
			{ bounds: { x: -5, y: -5, width: 20, height: 10 } }
		)[ 0 ].polygon.length,
		4
	);
});

test("concave hull follows a C-shaped cloud", () => {
	const r = random(5);
	const pts: Vector[] = [];

	while (pts.length < 600) {
		const p = {
			x: r() * 100,
			y: r() * 100
		};

		if (!(p.x > 30 && p.y > 30 && p.y < 70)) {
			pts.push(p);
		}
	}

	const loops = concaveHull(pts, { maxEdge: 12 });
	const a = loops.reduce((s, l) => s + polyArea(l), 0);

	assert.ok(a < Math.abs(polyArea(convexHull(pts))) * 0.85, `concave (${a})`);
	assert.ok(a > 100 * 100 * 0.6);
});

test("triangulate regions with holes and islands", () => {
	const ring = triangulate("M0 0H100V100H0Z M30 30V70H70V30Z");

	close(triArea(ring), 8400, 1e-9);

	const island = triangulate("M0 0H100V100H0Z M20 20V80H80V20Z M40 40H60V60H40Z");

	close(triArea(island), 10000 - 3600 + 400, 1e-9);

	const circle = triangulate(ellipsePath(0, 0, 50), { tolerance: 0.01 });

	close(triArea(circle), Math.PI * 2500, Math.PI * 2500 * 1e-3);

	const star = triangulate(starPath(0, 0, 50, 20, 7));

	close(triArea(star), Math.abs(area(starPath(0, 0, 50, 20, 7))), 1e-6);

	for (const t of [ ring, island, circle, star ]) {
		for (const [ a, b, c ] of t.triangles) {
			assert.ok(
				orient2d(t.points[ a ], t.points[ b ], t.points[ c ]) > 0,
				"no flipped triangles"
			);
		}
	}

	const two = triangulate("M0 0H10V10H0Z M20 0H30V10H20Z");

	close(triArea(two), 200, 1e-12);

	const evenodd = triangulate(
		"M0 0H100V100H0Z M30 30H70V70H30Z",
		{ fillRule: "evenodd" }
	);

	close(triArea(evenodd), 8400, 1e-9);

	// Edge flips make the fan of a regular polygon Delaunay: no triangle's
	// circumcircle holds another vertex.
	const ngon = triangulate(starPath(0, 0, 10, 10, 8));

	for (const [ a, b, c ] of ngon.triangles) {
		for (let k = 0; k < ngon.points.length; k++) {
			if (k !== a && k !== b && k !== c) {
				assert.ok(incircle(
					ngon.points[ a ],
					ngon.points[ b ],
					ngon.points[ c ],
					ngon.points[ k ]
				) <= 0);
			}
		}
	}
});

test("medial axis of a bar runs down its middle", () => {
	const m = medialAxis("M0 0H200V40H0Z");

	assert.ok(m.edges.length > 10);

	const middle = m.vertices.filter(v => v.point.x > 30 && v.point.x < 170);

	assert.ok(middle.length > 10);

	for (const v of middle) {
		close(v.point.y, 20, 1, "on the centre line");
		close(v.radius, 20, 1, "inscribed radius");
	}

	for (const v of m.vertices) {
		assert.ok(Geometry.contains("M0 0H200V40H0Z", v.point));
	}
});

test("signed distance field", () => {
	const f = signedDistanceField(
		ellipsePath(0, 0, 10),
		{
			width: 41,
			height: 41,
			bounds: { x: -20.5, y: -20.5, width: 41, height: 41 },
			tolerance: 1e-3
		}
	);

	for (let j = 0; j < 41; j += 5) {
		for (let i = 0; i < 41; i += 3) {
			const x = -20 + i;
			const y = -20 + j;

			close(
				f.data[ j * 41 + i ],
				Math.hypot(x, y) - 10,
				2e-3,
				`at ${x},${y}`
			);
		}
	}
});

test("closest points between paths", () => {
	const r = closestPoints(ellipsePath(0, 0, 10), ellipsePath(30, 0, 5))!;

	close(r.distance, 15, 1e-9);
	close(r.a.x, 10, 1e-6);
	close(r.b.x, 25, 1e-6);
	assert.equal(closestPoints("M0 0H10V10H0Z", "M5 5H20V20H5Z")!.distance, 0);

	const s = closestPoints("M0 0L100 0", "M50 10C60 20 70 20 80 10")!;

	close(s.distance, 10, 1e-9);
	assert.equal(closestPoints("", "M0 0H1"), null);
});

test("symmetry and similarity", () => {
	const star = symmetry(starPath(50, 50, 40, 16, 5));

	assert.equal(star.axes.length, 5);
	assert.equal(star.rotation, 5);

	const rect = symmetry(rectPath({ x: 0, y: 0, width: 100, height: 40 }));

	assert.deepEqual(
		rect.axes.map(a => Math.round(a.angle * 1000) / 1000),
		[ 0, 1.571 ]
	);
	assert.equal(rect.rotation, 2);

	const L = "M0 0H60V20H20V80H0Z";

	assert.equal(symmetry(L).axes.length, 0);
	assert.equal(symmetry(L).rotation, 1);

	const m = {
		a: Math.cos(0.7) * 2,
		b: Math.sin(0.7) * 2,
		c: -Math.sin(0.7) * 2,
		d: Math.cos(0.7) * 2,
		e: 30,
		f: -10
	};

	const sim = similarity(L, transformPath(L, m));

	assert.ok(sim.similar && !sim.congruent && !sim.mirrored);
	close(sim.scale, 2, 1e-9);

	for (const k of [ "a", "b", "c", "d", "e", "f" ] as const) {
		close(sim.transform[ k ], m[ k ], 1e-6, k);
	}

	const mirrored = similarity(
		L,
		transformPath(L, { a: -1, b: 0, c: 0, d: 1, e: 5, f: 5 })
	);

	assert.ok(mirrored.similar && mirrored.congruent && mirrored.mirrored);
	assert.ok(!similarity(
		L,
		transformPath(L, { a: -1, b: 0, c: 0, d: 1, e: 5, f: 5 }),
		{ allowMirror: false }
	).similar);
	assert.ok(!similarity(
		L,
		rectPath({ x: 0, y: 0, width: 60, height: 80 })
	).similar);
	assert.ok(!similarity(L, "").similar);
});

test("overlap ratios and collisions", () => {
	const a = rectPath({ x: 0, y: 0, width: 100, height: 100 });

	const o = Pathfinder.overlap(
		a,
		rectPath({ x: 50, y: 50, width: 100, height: 100 })
	);

	assert.deepEqual(
		[ o.intersection, o.union, o.ofA, o.ofB ],
		[ 2500, 17500, 0.25, 0.25 ]
	);
	close(o.iou, 1 / 7, 1e-12);

	const small = Pathfinder.overlap(
		a,
		rectPath({ x: 0, y: 0, width: 50, height: 100 })
	);

	assert.deepEqual(
		[ small.ofA, small.ofB ],
		[ 0.5, 1 ],
		"each ratio has its own denominator"
	);

	const hits = Pathfinder.collisions([
		a, rectPath({
			x: 50,
			y: 50,
			width: 100,
			height: 100
		}), rectPath({ x: 100, y: 0, width: 20, height: 20 }),
		rectPath({
			x: 10,
			y: 10,
			width: 20,
			height: 20
		}), rectPath({ x: 500, y: 0, width: 20, height: 20 })
	]);

	assert.deepEqual(hits.map(h => [ h.a, h.b, h.kind, h.area ]), [
		[ 0, 1, "overlap", 2500 ], [ 0, 2, "touch", 0 ], [ 0, 3, "contain", 400 ]
	]);
	// A shape inside another's hole does not collide with it.
	assert.deepEqual(
		Pathfinder.collisions([
			{ path: "M0 0H100V100H0Z M20 20H80V80H20Z", fillRule: "evenodd" },
			"M40 40H60V60H40Z"
		]),
		[]
	);
	assert.equal(
		Pathfinder.collisions(
			[ a, rectPath({ x: 100, y: 0, width: 20, height: 20 }) ],
			{ touching: false }
		).length,
		0
	);
});
