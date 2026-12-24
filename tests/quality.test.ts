/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Edit, Geometry, Path } from "../src/index.js";
import {
	toCurvePath,
	toPathData,
	type CurvePath
} from "../src/geometry/index.js";
import {
	ellipsePath,
	polygonPath,
	rectPath,
	starPath
} from "../src/shape/index.js";
import { transformPath } from "../src/transform/matrix/apply.js";
import { rng } from "./helpers/random.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

/**
 * The same geometry with arcs written as plain cubics (as imported from other
 * tools).
 */
const asCubics = (p: CurvePath) => toCurvePath(toPathData(
	p,
	{ arcs: false, precision: 12 }
));

const rotate = (p: CurvePath, a: number, dx = 0, dy = 0) => transformPath(
	p,
	{
		a: Math.cos(a),
		b: Math.sin(a),
		c: -Math.sin(a),
		d: Math.cos(a),
		e: dx,
		f: dy
	}
);

test("deviation measures the distance between two outlines both ways", () => {
	close(Geometry.deviation("M0 0H10V10H0Z", "M0 0H10V11H0Z").max, 1, 1e-9);
	close(Geometry.deviation("M0 0H10", "M0 0H10").max, 0, 1e-12);

	const d = Geometry.deviation("M0 0H10", "M0 0H20");

	close(d.aToB, 0, 1e-12);
	close(d.bToA, 10, 1e-12);
});

test("recognizeArcs restores circles and ellipses from cubic approximations", () => {
	const circle = Edit.recognizeArcs(
		asCubics(ellipsePath(10, 20, 30, 30)),
		{ tolerance: 0.01 }
	);

	assert.equal(
		circle.toString(),
		"M-20 20A30 30 0 1 1 10 50A30 30 0 0 1 -20 20Z",
		"the standard approximation is recovered exactly"
	);

	const ellipse = asCubics(rotate(ellipsePath(0, 0, 40, 15), 0.4, 5, 5));

	const arcs = Edit.recognizeArcs(
		ellipse,
		{ tolerance: 0.02 }
	).toCurves()[ 0 ]!.curves;

	assert.ok(arcs.every(c => c.arc));

	const a = arcs[ 0 ]!.arc!;

	close(Math.max(a.rx, a.ry), 40, 1e-6);
	close(Math.min(a.rx, a.ry), 15, 1e-6);
	close(
		Geometry.area(arcs.length
			? [ { start: arcs[ 0 ]!.p0, curves: arcs, closed: true } ]
			: []),
		Math.PI * 600,
		1e-4
	);

	const corners = Edit.recognizeArcs(
		asCubics(rectPath({ x: 0, y: 0, width: 50, height: 30, radius: 6 })),
		{ tolerance: 0.01 }
	);

	assert.equal(corners.toCurves()[ 0 ]!.curves.filter(c => c.arc).length, 4);
	assert.equal(
		corners.toString(),
		Path.from(rectPath({
			x: 0,
			y: 0,
			width: 50,
			height: 30,
			radius: 6
		})).toString()
	);

	// Free-form curves and lines are left alone; end points never move.
	const free = "M0 0C10 30 40 -20 50 10L60 0";

	assert.equal(
		Edit.recognizeArcs(free, { tolerance: 0.01 }).toString(),
		Path.from(toCurvePath(free)).toString()
	);
	assert.ok(Geometry.deviation(
		Edit.recognizeArcs(ellipse, { tolerance: 0.02 }),
		ellipse
	).max <= 0.02);
});

test(
	"recognize finds rectangles, rounded rectangles, ellipses and polygons",
	() => {
		assert.deepEqual(
			Geometry.recognize(rectPath({ x: 0, y: 0, width: 50, height: 30 })),
			{
				kind: "rect",
				center: { x: 25, y: 15 },
				width: 50,
				height: 30,
				rotation: 0,
				radius: 0
			}
		);

		const turned = Geometry.recognize(rotate(
			rectPath({ x: -25, y: -15, width: 50, height: 30 }),
			1.2,
			7,
			3
		));

		assert.equal(turned?.kind, "rect");

		if (turned?.kind === "rect") {
			close(turned.rotation, 1.2 - Math.PI / 2, 1e-9);
			close(turned.width, 30, 1e-9);
			close(turned.height, 50, 1e-9);
		}

		const rounded = Geometry.recognize(
			asCubics(rectPath({
				x: 0,
				y: 0,
				width: 50,
				height: 30,
				radius: 6
			})),
			{ tolerance: 0.01 }
		);

		assert.equal(rounded?.kind, "rect");

		if (rounded?.kind === "rect") {
			close(rounded.radius, 6, 1e-9);
			close(rounded.width, 50, 1e-9);
			close(rounded.height, 30, 1e-9);
		}

		const ellipse = Geometry.recognize(
			asCubics(rotate(ellipsePath(0, 0, 40, 15), 0.4, 5, 5)),
			{ tolerance: 0.02 }
		);

		assert.equal(ellipse?.kind, "ellipse");

		if (ellipse?.kind === "ellipse") {
			close(ellipse.rx, 40, 1e-6);
			close(ellipse.ry, 15, 1e-6);
			close(ellipse.rotation, 0.4, 1e-6);
			close(ellipse.center.x, 5, 1e-6);
		}

		assert.deepEqual(
			Geometry.recognize(ellipsePath(3, 4, 10, 10)),
			{
				kind: "ellipse",
				center: { x: 3, y: 4 },
				rx: 10,
				ry: 10,
				rotation: 0
			}
		);

		const hexagon = Geometry.recognize(polygonPath(0, 0, 10, 6));

		assert.equal(
			hexagon?.kind === "polygon"
				&& hexagon.regular
				&& hexagon.points.length,
			6
		);

		const star = Geometry.recognize(starPath(0, 0, 10, 4, 5));

		assert.equal(
			star?.kind === "polygon" && !star.regular && star.points.length,
			10
		);
		assert.equal(Geometry.recognize("M0 0C10 30 40 -20 50 10Z"), null);
		assert.equal(
			Geometry.recognize("M0 0H10V10H0"),
			null,
			"open contours are not shapes"
		);
	}
);

test(
	"simplify keeps arcs, corners and holes and never exceeds its tolerance",
	() => {
		const r = rng(11);

		const noisy = Array.from(
			{ length: 200 },
			(_, i) => `${i === 0 ? "M" : "L"}${(i * 2).toFixed(3)} ${(40 * Math.sin(i / 30) + (r() - 0.5) * 0.4).toFixed(3)}`
		).join("");

		const out = Edit.simplify(noisy, { tolerance: 0.5 });

		assert.ok(
			out.toCurves()[ 0 ]!.curves.length < 30,
			`${out.toCurves()[ 0 ]!.curves.length} curves`
		);
		assert.ok(Geometry.deviation(out, noisy).max <= 0.5 + 1e-9);

		const ring = [
			...ellipsePath(0, 0, 30, 30),
			...ellipsePath(0, 0, 10, 10).map(c => ({ ...c, curves: c.curves }))
		];

		const kept = Edit.simplify(ring, { tolerance: 0.5 });

		assert.equal(kept.toCurves().length, 2, "holes are kept");
		assert.equal(
			kept.toString(),
			Path.from(ring).toString(),
			"arcs stay exact arcs"
		);

		const square = Edit.simplify("M0 0H10V10H0Z", { tolerance: 2 });

		assert.equal(
			square.toString(),
			"M0 0L10 0L10 10L0 10Z",
			"corners stay"
		);
	}
);

test("continuity reports G0, G1 and G2 joints", () => {
	assert.ok(
		Geometry.continuity(ellipsePath(
			0,
			0,
			30,
			10
		)).every(j => j.level === 2),
		"an ellipse is curvature-continuous"
	);
	assert.deepEqual(
		Geometry.continuity("M0 0H10V10H0Z").map(j => j.level),
		[ 0, 0, 0, 0 ]
	);

	const joints = Geometry.continuity("M0 0C10 0 20 10 30 10C45 10 50 0 60 0");

	assert.equal(joints.length, 1);
	assert.equal(joints[ 0 ]!.level, 1);
});

test("smooth makes joints G1 or G2 and leaves corners, lines and arcs alone", () => {
	const kinked = "M0 0C10 0 20 10 30 10C40 12 50 0 60 0";

	assert.equal(Geometry.continuity(kinked)[ 0 ]!.level, 0);
	assert.equal(Geometry.continuity(Edit.smooth(kinked))[ 0 ]!.level, 1);

	const g2 = Edit.smooth(kinked, { continuity: "g2" });

	assert.equal(Geometry.continuity(g2)[ 0 ]!.level, 2);

	assert.equal(
		Edit.smooth("M0 0H10V10H0Z").toString(),
		"M0 0L10 0L10 10L0 10Z"
	);

	// Next to a line, the cubic is turned to the line's direction.
	const lineThenCurve = Edit.smooth("M0 0L10 0C20 1 30 10 40 10");

	assert.equal(Geometry.continuity(lineThenCurve)[ 0 ]!.level, 1);
	assert.ok(lineThenCurve.toCurves()[ 0 ]!.curves[ 0 ]!.line);

	// A tolerance stops changes that move the outline too far.
	const big = "M0 0C10 0 20 10 30 10C40 20 50 0 60 0";

	assert.equal(
		Edit.smooth(big, { angle: 60, tolerance: 0.01 }).toString(),
		Path.from(toCurvePath(big)).toString()
	);
	assert.notEqual(
		Edit.smooth(big, { angle: 60 }).toString(),
		Path.from(toCurvePath(big)).toString()
	);
});

test("fit with continuity g2 keeps curvature continuous at smooth joints", () => {
	const samples = Array.from(
		{ length: 200 },
		(_, i) => ({ x: i, y: 30 * Math.sin(i / 20) + 10 * Math.sin(i / 7) })
	);

	const fit = Edit.fit(samples, { tolerance: 0.2, continuity: "g2" });
	const joints = Geometry.continuity(fit, { curvature: 1e-2 });

	assert.ok(joints.length > 2);
	// Joints at an inflection cannot be G2 by moving handles along the tangent,
	// and some
	// need more change than the tolerance allows; most become G2.
	assert.ok(joints.every(j => j.level >= 1));

	const g2 = joints.filter(j => j.level === 2).length;

	const before = Geometry.continuity(
		Edit.fit(samples, { tolerance: 0.2 }),
		{ curvature: 1e-2 }
	).filter(j => j.level === 2).length;

	assert.ok(
		g2 >= joints.length * 0.6 && g2 > before,
		`${g2} of ${joints.length} (was ${before})`
	);

	const poly = toCurvePath(samples.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(""));

	assert.ok(Geometry.deviation(fit, poly).aToB <= 0.45);
});

test("normalize is lossless and idempotent", () => {
	const messy = "M0 0H5H10V10V10H0ZM3 3Z";
	const once = Edit.normalize(messy);

	assert.equal(once.toString(), "M0 0L10 0L10 10L0 10Z");
	assert.equal(Edit.normalize(once).toString(), once.toString());
	assert.equal(
		Edit.normalize(
			asCubics(ellipsePath(0, 0, 10, 10)),
			{ arcs: 0.01 }
		).toString(),
		"M-10 0A10 10 0 1 1 0 10A10 10 0 0 1 -10 0Z"
	);
});
