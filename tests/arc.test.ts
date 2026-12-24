/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Edit, Geometry, Path, Pathfinder, Transform } from "../src/index.js";
import {
	area,
	bounds,
	curveLength,
	intersections,
	pointAt,
	toCurvePath,
	toPathData,
	type ArcInfo,
	type CurvePath
} from "../src/geometry/index.js";
import { ellipsePath, rectPath } from "../src/shape/index.js";
import { transformPath } from "../src/transform/matrix/apply.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

/**
 * Distance of `p` from the ellipse of `a`, in its own units (0 on the ellipse).
 */
function offEllipse(a: ArcInfo, p: { x: number; y: number }): number {
	const cr = Math.cos(a.rotation);
	const sr = Math.sin(a.rotation);
	const dx = p.x - a.center.x;
	const dy = p.y - a.center.y;

	return Math.abs(Math.hypot(
		(cr * dx + sr * dy) / a.rx,
		(-sr * dx + cr * dy) / a.ry
	) - 1) * Math.min(a.rx, a.ry);
}

const arcs = (p: CurvePath) => p.flatMap(c => c.curves).filter(c => c.arc);

test("arcs are kept from SVG, circles, ellipses and rounded rectangles", () => {
	const parsed = toCurvePath("M0 0A10 10 0 0 1 20 0");

	assert.ok(parsed[ 0 ]!.curves.every(c => c.arc));
	assert.equal(Path.from(parsed).toString(), "M0 0A10 10 0 0 1 20 0");
	assert.equal(arcs(ellipsePath(0, 0, 20, 10)).length, 4);
	assert.equal(
		arcs(rectPath({ x: 0, y: 0, width: 50, height: 30, radius: 5 })).length,
		4
	);
	assert.equal(
		toPathData(ellipsePath(0, 0, 20, 10)),
		"M-20 0A20 10 0 1 1 0 10A20 10 0 0 1 -20 0Z"
	);
	assert.equal(
		toPathData(ellipsePath(0, 0, 20, 10), { arcs: false }).includes("A"),
		false
	);

	// Every evaluated point is on the true ellipse, not on the cubic
	// approximation.
	for (const c of arcs(toCurvePath("M3 7A30 12 25 1 0 40 -5"))) {
		for (let k = 0; k <= 10; k++) {
			assert.ok(offEllipse(c.arc!, pointAt(c, k / 10)) < 1e-12);
		}
	}
});

test("exact measurement: length, area and bounds", () => {
	const circle = ellipsePath(5, 5, 10, 10);

	close(Geometry.length(circle), 2 * Math.PI * 10, 1e-12);
	close(area(circle), Math.PI * 100, 1e-11);

	const ellipse = ellipsePath(0, 0, 30, 10);

	close(Math.abs(area(ellipse)), Math.PI * 300, 1e-10);

	// Reference perimeter: Gauss–Kummer series π(a + b) Σ C(½, n)² hⁿ.
	const a = 30;
	const b = 10;
	const h = ((a - b) / (a + b)) ** 2;
	let sum = 0;

	for (let n = 0, c = 1; n < 60; n++) {
		sum += c * c * h ** n;
		c *= (0.5 - n) / (n + 1);
	}

	close(Geometry.length(ellipse), Math.PI * (a + b) * sum, 1e-11);

	const rotated = transformPath(
		ellipse,
		{
			a: Math.cos(0.5),
			b: Math.sin(0.5),
			c: -Math.sin(0.5),
			d: Math.cos(0.5),
			e: 0,
			f: 0
		}
	);

	const box = bounds(rotated)!;

	close(
		box.width / 2,
		Math.sqrt((30 * Math.cos(0.5)) ** 2 + (10 * Math.sin(0.5)) ** 2),
		1e-12
	);
	close(
		box.height / 2,
		Math.sqrt((30 * Math.sin(0.5)) ** 2 + (10 * Math.cos(0.5)) ** 2),
		1e-12
	);
	close(
		curveLength(rotated[ 0 ]!.curves[ 0 ]!),
		curveLength(ellipse[ 0 ]!.curves[ 0 ]!),
		1e-12
	);
});

test("affine transforms keep arcs exact, including skew and mirroring", () => {
	const source = toCurvePath("M3 7A30 12 25 0 1 40 -5A8 8 0 1 0 10 20");

	for (const m of [
		{ a: 2, b: 0, c: 0, d: 0.5, e: 10, f: -3 },
		{ a: 1, b: 0.3, c: 0.7, d: 1, e: 0, f: 0 },
		{ a: -1, b: 0, c: 0, d: 1, e: 5, f: 5 },
		{ a: 0.2, b: -1.3, c: 0.9, d: 0.4, e: 1e6, f: -2e5 }
	]) {
		const moved = transformPath(source, m);
		const original = source[ 0 ]!.curves;
		const after = moved[ 0 ]!.curves;

		after.forEach((c, i) => {
			assert.ok(c.arc, "still an arc");

			for (const t of [ 0, 0.3, 0.7, 1 ]) {
				const p = pointAt(original[ i ]!, t);
				const q = pointAt(c, t);
				const x = m.a * p.x + m.c * p.y + m.e;
				const y = m.b * p.x + m.d * p.y + m.f;

				close(
					Math.hypot(q.x - x, q.y - y),
					0,
					1e-9 * Math.max(1, Math.abs(m.e), Math.abs(m.f))
				);
			}
		});

		const det = m.a * m.d - m.b * m.c;

		close(
			area(moved),
			area(source) * det,
			1e-9 * Math.abs(area(source) * det) + 1e-6
		);
	}
});

test("rect minus ellipse: exact vertices, true arcs, exact area", () => {
	const out = Pathfinder.subtract(
		rectPath({ x: 0, y: 0, width: 100, height: 60 }),
		ellipsePath(100, 30, 40, 20)
	);

	assert.equal(
		out.toString(),
		"M0 0L100 0L100 10A40 20 0 0 0 100 50L100 60L0 60Z"
	);
	close(Geometry.area(out), 6000 - (Math.PI * 40 * 20) / 2, 1e-9);

	const curves = out.toCurves()[ 0 ]!.curves;

	assert.equal(curves.length, 7);
	assert.ok(curves.filter(c => c.arc).every(c => [ 0, 0.25, 0.5, 0.75, 1 ].every(t => offEllipse(
		c.arc!,
		pointAt(c, t)
	) < 1e-12)));
});

test("boolean operations on circles match the analytic areas", () => {
	const r = 10;
	const d = 12;
	const lens = 2 * r * r * Math.acos(d / (2 * r)) - (d / 2) * Math.sqrt(4 * r * r - d * d);
	const a = ellipsePath(0, 0, r);
	const b = ellipsePath(d, 0, r);

	close(Geometry.area(Pathfinder.intersect([ a, b ])), lens, 1e-10);
	close(
		Geometry.area(Pathfinder.unite([ a, b ])),
		2 * Math.PI * r * r - lens,
		1e-10
	);
	close(
		Geometry.area(Pathfinder.subtract(a, b)),
		Math.PI * r * r - lens,
		1e-10
	);
	assert.match(
		Pathfinder.intersect([ a, b ]).toString(),
		/^M[^A-Z]*(A[^A-Z]*){2}Z$/,
		"the lens is two arcs"
	);

	// Ellipse × ellipse (rotated): area is conserved by divide.
	const e1 = ellipsePath(0, 0, 30, 10);

	const e2 = transformPath(
		ellipsePath(0, 0, 30, 10),
		{ a: 0, b: 1, c: -1, d: 0, e: 5, f: 0 }
	);

	const faces = Pathfinder.divide([ e1, e2 ]);

	close(
		faces.reduce((s, f) => s + Geometry.area(f.path), 0),
		Geometry.area(Pathfinder.unite([ e1, e2 ])),
		1e-9
	);
});

test("intersections with arcs are exact", () => {
	const circle = ellipsePath(0, 0, 10, 10);

	for (const h of intersections(circle, "M-20 3L20 7")) {
		close(Math.hypot(h.point.x, h.point.y), 10, 1e-12);
		close(h.point.y, 3 + (h.point.x + 20) / 10, 1e-12);
	}

	const hits = intersections(circle, ellipsePath(10, 0, 10, 10));

	assert.equal(hits.length, 2);

	for (const h of hits) {
		close(h.point.x, 5, 1e-12);
		close(Math.abs(h.point.y), Math.sqrt(75), 1e-12);
	}

	assert.deepEqual(
		intersections(circle, "M-20 10H20").map(h => h.kind),
		[ "tangent" ]
	);
});

test("slicing and splitting keep arcs", () => {
	const disc = ellipsePath(0, 0, 10, 10);
	const halves = Pathfinder.slice(disc, "M-20 0H20");

	assert.equal(halves.length, 2);
	halves.forEach(h => close(
		Math.abs(Geometry.area(h)),
		(Math.PI * 100) / 2,
		1e-10
	));
	assert.ok(halves.every(h => h.toString().includes("A")));

	const split = Edit.insertAnchor(disc, { contour: 0, curve: 0, t: 0.3 });

	assert.equal(arcs(split.toCurves()).length, 5);
	assert.equal(
		split.toString(),
		Path.from(disc).toString(),
		"an added anchor on an arc does not change the A commands"
	);
	assert.equal(
		Edit.clean(split).toCurves()[ 0 ]!.curves.length,
		4,
		"clean joins the pieces back"
	);

	const corner = Edit.convertAnchor(disc, 0, 1, "corner");

	assert.equal(
		arcs(corner.toCurves()).length,
		2,
		"edited handles turn the touched arcs into cubics"
	);
});

test("arcs far from the origin stay exact", () => {
	const far = Transform.translate(
		Path.from(ellipsePath(0, 0, 25, 25)),
		1e8,
		-1e8
	);

	close(Geometry.area(far), Math.PI * 625, 1e-6);

	const cut = Pathfinder.subtract(
		far,
		Transform.translate(
			Path.from(rectPath({ x: 0, y: -50, width: 50, height: 100 })),
			1e8,
			-1e8
		)
	);

	close(Geometry.area(cut), (Math.PI * 625) / 2, 1e-6);
});
