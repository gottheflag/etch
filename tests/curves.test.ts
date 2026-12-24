/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Edit } from "../src/index.js";
import {
	area,
	continuity,
	curvatureAt,
	curveLength,
	deviation,
	toCurvePath,
	toPathData,
	type CurvePath
} from "../src/geometry/index.js";
import {
	autoSmooth,
	extendPath,
	fair,
	joinSmooth,
	reconstruct,
	removeAnchors,
	resample,
	shapeCorners,
	subdivide,
	trimAt
} from "../src/edit/index.js";
import { ellipsePath } from "../src/shape/index.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

const length = (p: CurvePath) => p.reduce(
	(s, c) => s + c.curves.reduce((t, k) => t + curveLength(k), 0),
	0
);

test("auto smooth gives every interior anchor one tangent", () => {
	const smooth = autoSmooth("M0 0L50 50L100 0L150 50L200 0");

	assert.ok(continuity(smooth).every(j => j.level >= 1));
	assert.equal(
		toCurvePath("M0 0L50 50L100 0")[ 0 ]!.curves.length,
		autoSmooth("M0 0L50 50L100 0")[ 0 ]!.curves.length,
		"anchors stay where they are"
	);

	const closed = autoSmooth("M0 0H100V100H0Z");

	assert.ok(continuity(closed).every(j => j.level >= 1));

	const only = autoSmooth(
		"M0 0L50 50L100 0L150 50",
		{ anchors: [ [ 0, 1 ] ] }
	);

	assert.deepEqual(continuity(only).map(j => j.level >= 1), [ true, false ]);
});

test(
	"removeAnchors reports the deviation and keeps anchors that would move too much",
	() => {
		const wave = "M0 0C10 10 20 10 30 0C40 -10 50 -10 60 0";
		const r = removeAnchors(wave, [ [ 0, 1 ] ]);

		assert.equal(r.path[ 0 ]!.curves.length, 1);
		close(r.deviation, deviation(r.path, wave).max, 1e-12);

		const kept = removeAnchors(
			"M0 0H50V50",
			[ [ 0, 1 ] ],
			{ tolerance: 1 }
		);

		assert.deepEqual(kept.kept, [ [ 0, 1 ] ]);
		close(kept.deviation, 0, 1e-12);

		const easy = removeAnchors(
			"M0 0H25H50",
			[ [ 0, 1 ] ],
			{ tolerance: 1e-9 }
		);

		assert.deepEqual(easy.removed, [ [ 0, 1 ] ]);
	}
);

test(
	"reconstruct chains fragments, reversing where needed, and closes loops",
	() => {
		assert.equal(
			toPathData(reconstruct("M0 0H10 M10 10V0 M0 10H10 M0 10V0")),
			"M0 0L10 0L10 10L0 10Z"
		);
		assert.equal(
			toPathData(reconstruct("M0 0H10 M10 0.0000001V10", { gap: 1e-6 })),
			"M0 0L10 0L10 10"
		);
		assert.equal(
			reconstruct("M0 0H10 M20 0H30").length,
			2,
			"pieces too far apart stay apart"
		);
	}
);

test("joinSmooth bridges two paths with G0, G1 or G2 continuity", () => {
	const a = "M0 0C10 0 20 10 30 10";
	const b = "M60 10C70 10 80 0 90 0";

	assert.equal(
		toPathData(Edit.joinSmooth(
			a,
			b,
			{ continuity: "g0" }
		)).includes("L60 10"),
		true
	);

	const g1 = Edit.joinSmooth(a, b);

	assert.deepEqual(continuity(g1).map(j => j.level >= 1), [ true, true ]);

	// Two arcs of one circle: the bridge can match their curvature at both
	// ends.
	const g2 = Edit.joinSmooth(
		"M0 0A50 50 0 0 1 50 50",
		"M25 93.30127A50 50 0 0 1 0 100",
		{ continuity: "g2" }
	);

	assert.ok(
		continuity(g2, { curvature: 2e-2 }).every(j => j.level === 2),
		continuity(g2).map(j => j.curvature.join("/")).join(" ")
	);
});

test("extend continues straight, along the arc, or along the cubic", () => {
	assert.equal(toPathData(extendPath("M0 0H10", 5)), "M0 0L15 0");
	assert.equal(
		toPathData(extendPath("M0 0H10", 5, { at: "both" })),
		"M-5 0L15 0"
	);
	assert.equal(
		toPathData(extendPath(
			"M10 0A10 10 0 0 1 0 10",
			Math.PI * 5,
			{ mode: "curve" }
		)),
		"M10 0A10 10 0 0 1 -10 0"
	);

	const cubic = "M0 0C10 10 20 10 30 0";

	close(
		length(extendPath(
			cubic,
			10,
			{ mode: "curve" }
		)) - length(toCurvePath(cubic)),
		10,
		1e-6
	);
	assert.equal(
		extendPath(cubic, 10, { mode: "curve" })[ 0 ]!.curves.length,
		1,
		"the same cubic, longer"
	);
	close(
		curvatureAt(
			extendPath(cubic, 10, { mode: "curve" })[ 0 ]!.curves[ 0 ]!,
			0
		),
		curvatureAt(toCurvePath(cubic)[ 0 ]!.curves[ 0 ]!, 0),
		1e-9
	);
});

test("trimAt removes the piece between intersections nearest the pick", () => {
	assert.equal(
		toPathData(trimAt("M0 0H100", "M30 -10V10M60 -10V10", { x: 45, y: 1 })),
		"M0 0L30 0M60 0L100 0"
	);
	assert.equal(
		toPathData(trimAt("M0 0H100", "M30 -10V10M60 -10V10", { x: 90, y: 0 })),
		"M0 0L60 0"
	);
	assert.equal(
		toPathData(trimAt("M0 0H100V100H0Z", "M50 -10V110", { x: 99, y: 50 })),
		"M50 100L0 100L0 0L50 0"
	);
	assert.equal(
		trimAt("M0 0L10 10L10 0L0 10", null, { x: 10, y: 5 }).length,
		2,
		"self-intersections cut too"
	);
});

test("subdivide and resample", () => {
	const arc = "M0 0A50 50 0 0 1 100 0";
	const pieces = subdivide(arc, { maxAngle: 20 });

	assert.ok(pieces[ 0 ]!.curves.length >= 9);
	assert.ok(deviation(pieces, arc).max < 1e-9, "the outline is unchanged");
	assert.ok(pieces[ 0 ]!.curves.every(c => c.arc), "arcs stay arcs");
	assert.ok(subdivide(
		"M0 0C0 100 100 100 100 0",
		{ tolerance: 0.1 }
	)[ 0 ]!.curves.length > 4);

	const even = resample(ellipsePath(0, 0, 50), { count: 12 })[ 0 ]!;

	assert.equal(even.length, 12);
	even.forEach((s, i) => close(
		s.distance,
		(i * 2 * Math.PI * 50) / 12,
		1e-6
	));
	even.forEach(s => close(Math.hypot(s.x, s.y), 50, 1e-9));

	const adaptive = resample(
		"M0 0H100C150 0 150 50 100 50",
		{ tolerance: 0.5 }
	)[ 0 ]!;

	assert.ok(
		adaptive.filter(s => s.x <= 100 && s.y === 0).length <= 2,
		"straight parts need no samples"
	);
	assert.ok(adaptive.length > 4);
});

test("fair evens out curvature within the tolerance", () => {
	const wobbly = "M0 0" + Array.from(
		{ length: 30 },
		(_, i) => `L${(i + 1) * 10} ${(i % 2 ? 0.4 : -0.4) + Math.sin(i / 4) * 30}`
	).join("");

	const out = fair(wobbly, { tolerance: 1 });

	assert.ok(deviation(out, wobbly).max <= 1.5);
	assert.ok(
		out[ 0 ]!.curves.length < 16,
		`${out[ 0 ]!.curves.length} curves (from 30)`
	);

	const variation = (p: CurvePath) => {
		const ks: number[] = [];

		for (const c of p[ 0 ]!.curves) {
			for (let t = 0; t <= 1; t += 0.1) {
				ks.push(curvatureAt(c, t));
			}
		}

		let v = 0;

		for (let i = 1; i < ks.length; i++) {
			v += Math.abs(ks[ i ]! - ks[ i - 1 ]!);
		}

		return v;
	};

	assert.ok(variation(out) < variation(Edit.fit(
		toCurvePath(wobbly)[ 0 ]!.curves.map(c => c.p0),
		{ tolerance: 0.1 }
	).toCurves()));
	assert.equal(
		toPathData(fair("M0 0H100V100H0Z")),
		"M0 0L100 0L100 100L0 100Z",
		"corners and straight sides stay"
	);
});

test("corners: fillet, chamfer, inverted, asymmetric", () => {
	const sq = "M0 0H100V100H0Z";

	close(
		area(shapeCorners(sq, { size: 10 })),
		10000 - 400 + Math.PI * 100,
		1e-9
	);
	close(area(shapeCorners(sq, { kind: "chamfer", size: 10 })), 9800, 1e-9);
	close(
		area(shapeCorners(sq, { kind: "inverted", size: 10 })),
		10000 - Math.PI * 100,
		1e-9
	);
	close(
		area(shapeCorners(sq, { kind: "chamfer", size: [ 20, 5 ] })),
		10000 - 4 * 50,
		1e-9
	);
	assert.equal(
		toPathData(shapeCorners(
			"M0 0H100V100",
			{ kind: "chamfer", size: [ 20, 5 ] }
		)),
		"M0 0L80 0L100 5L100 100"
	);
	assert.equal(
		toPathData(shapeCorners(sq, { size: (c, a) => (a === 2 ? 10 : 0) })),
		"M0 0L100 0L100 90A10 10 0 0 1 90 100L0 100Z"
	);

	const curved = shapeCorners(
		"M0 0C30 -20 70 -20 100 0L50 80Z",
		{ kind: "chamfer", size: 8 }
	);

	assert.equal(curved[ 0 ]!.curves.length, 6);
});
