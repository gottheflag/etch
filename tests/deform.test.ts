/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Transform } from "../src/index.js";
import {
	area,
	bounds,
	deviation,
	fillCurves,
	pointAt,
	toCurvePath,
	toPathData,
	type CurvePath,
	type PathInput
} from "../src/geometry/index.js";
import {
	blend,
	bendAlongPath,
	envelope,
	freeFormDeform,
	fromPolar,
	homography,
	inflate,
	latticeGrid,
	meshWarp,
	morph,
	perspective,
	polarWarp,
	ripple,
	taper,
	twist,
	wave
} from "../src/transform/index.js";
import { nearestPoint } from "../src/geometry/measure/nearest.js";
import { ellipsePath, rectPath, starPath } from "../src/shape/index.js";
import type { Vector } from "../src/types.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

const square = rectPath({ x: 0, y: 0, width: 100, height: 100 });

const glyph = "M10 90C10 40 40 10 50 10S90 40 90 90H70C70 60 60 30 50 30S30 60 30 90Z";

/** Every point of the exact image lies within `tol` of the result (sampled). */
function followsMap(
	src: PathInput,
	result: CurvePath,
	map: (p: Vector) => Vector,
	tol: number
) {
	for (const c of toCurvePath(src)) {
		for (const s of c.closed ? fillCurves(c) : c.curves) {
			for (let i = 0; i <= 16; i++) {
				const want = map(pointAt(s, i / 16));
				const d = nearestPoint(result, want)!.distance;

				assert.ok(d <= tol, `image point off by ${d}`);
			}
		}
	}
}

test("identity lattices and envelopes leave the path alone", () => {
	const b = bounds(glyph)!;

	for (const r of [
		freeFormDeform(glyph, latticeGrid(b, 4, 3)),
		meshWarp(glyph, latticeGrid(b, 3, 5))
	]) {
		assert.ok(deviation(r, glyph).max < 1e-6);
	}

	const flat = envelope(square, {
		top: [
			{ x: 0, y: 0 },
			{ x: 33, y: 0 },
			{ x: 66, y: 0 },
			{ x: 100, y: 0 }
		],
		right: [
			{ x: 100, y: 0 },
			{ x: 100, y: 33 },
			{ x: 100, y: 66 },
			{ x: 100, y: 100 }
		],
		bottom: [
			{ x: 0, y: 100 },
			{ x: 33, y: 100 },
			{ x: 66, y: 100 },
			{ x: 100, y: 100 }
		],
		left: [
			{ x: 0, y: 0 },
			{ x: 0, y: 33 },
			{ x: 0, y: 66 },
			{ x: 0, y: 100 }
		]
	});

	assert.equal(
		toPathData(flat),
		"M0 0L100 0L100 100L0 100Z",
		"lines stay lines"
	);
});

test("envelope follows its edges", () => {
	const arch = envelope(square, {
		top: [
			{ x: 0, y: 0 },
			{ x: 33, y: -30 },
			{ x: 66, y: -30 },
			{ x: 100, y: 0 }
		],
		right: [
			{ x: 100, y: 0 },
			{ x: 100, y: 33 },
			{ x: 100, y: 66 },
			{ x: 100, y: 100 }
		],
		bottom: [
			{ x: 0, y: 100 },
			{ x: 33, y: 100 },
			{ x: 66, y: 100 },
			{ x: 100, y: 100 }
		],
		left: [
			{ x: 0, y: 0 },
			{ x: 0, y: 33 },
			{ x: 0, y: 66 },
			{ x: 0, y: 100 }
		]
	});

	// The area under the top edge: 50 × 30 (a cubic with both handles at height
	// h adds 0.5 · width · h).
	close(area(arch), 11500, 2);
	close(bounds(arch)!.y, -22.5, 0.1);
});

test("perspective keeps lines straight and moves the corners", () => {
	const corners: [ Vector, Vector, Vector, Vector ] = [
		{ x: 20, y: 0 },
		{ x: 80, y: 0 },
		{ x: 100, y: 100 },
		{ x: 0, y: 100 }
	];

	assert.equal(
		toPathData(perspective(square, corners)),
		"M20 0L80 0L100 100L0 100Z"
	);

	const H = homography(
		[
			{ x: 0, y: 0 },
			{ x: 100, y: 0 },
			{ x: 100, y: 100 },
			{ x: 0, y: 100 }
		],
		corners
	)!;

	const map = (p: Vector) => {
		const w = H[ 6 ] * p.x + H[ 7 ] * p.y + H[ 8 ];

		return {
			x: (H[ 0 ] * p.x + H[ 1 ] * p.y + H[ 2 ]) / w,
			y: (H[ 3 ] * p.x + H[ 4 ] * p.y + H[ 5 ]) / w
		};
	};

	const circle = ellipsePath(50, 50, 40);

	followsMap(
		circle,
		perspective(
			circle,
			corners,
			{ bounds: { x: 0, y: 0, width: 100, height: 100 } }
		),
		map,
		0.1
	);
	assert.throws(() => perspective(
		square,
		[ { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 } ]
	));
});

test("wave, twist, inflate, ripple follow their mappings", () => {
	const tol = 0.1 + 1e-9;

	followsMap(
		glyph,
		wave(glyph, { amplitude: 6, wavelength: 30 }),
		p => ({ x: p.x, y: p.y + 6 * Math.sin((2 * Math.PI * p.x) / 30) }),
		tol
	);

	// The implicit closing line bends too.
	const side = wave(
		"M0 0H100V100H0Z",
		{ amplitude: 5, wavelength: 40, axis: "y" }
	);

	followsMap(
		"M0 0H100V100H0Z",
		side,
		p => ({ x: p.x + 5 * Math.sin((2 * Math.PI * p.y) / 40), y: p.y }),
		tol
	);
	// A line whose samples sit on the wave's zeros is still bent, and a lone
	// straight mapped midpoint is no proof of a line.
	assert.ok(!toCurvePath(wave(
		"M0 0H40",
		{ amplitude: 6, wavelength: 20 }
	))[ 0 ].curves.some(c => c.line));
	followsMap(
		"M90 90H70",
		wave("M90 90H70", { amplitude: 6, wavelength: 30 }),
		p => ({ x: p.x, y: p.y + 6 * Math.sin((2 * Math.PI * p.x) / 30) }),
		0.1
	);

	const tw = twist(square, 90);

	close(
		area(tw),
		10000,
		5,
		"twist keeps the area roughly (it is not area-preserving everywhere)"
	);
	assert.ok(deviation(tw, square).max > 5);
	assert.ok(area(inflate(square, 0.5)) > 10000
		&& area(inflate(square, -0.4)) < 10000);
	assert.ok(deviation(
		ripple(square, { amplitude: 3, wavelength: 20 }),
		square
	).max <= 3 + 1e-6);
	close(area(taper(square)), 5000, 1e-6);
	close(area(taper(square, { axis: "y", start: 0.5, end: 1 })), 7500, 1e-6);
});

test("bend along a path", () => {
	const bar = rectPath({ x: 0, y: 0, width: 100, height: 10 });

	// Along a straight spine the bend is a translation.
	assert.ok(deviation(
		bendAlongPath(bar, "M20 50H300"),
		"M20 45H120V55H20Z"
	).max < 1e-9);

	// Around a circle with stretch the bar becomes a ring 95…105.
	const ring = bendAlongPath(
		bar,
		ellipsePath(0, 0, 100),
		{ stretch: true, tolerance: 0.01 }
	);

	close(Math.abs(area(ring)), Math.PI * (105 ** 2 - 95 ** 2), 15);

	const b = bounds(ring)!;

	close(b.width, 210, 0.05);
	assert.ok(Transform.bend(
		bar,
		"M0 0C50 -50 150 50 200 0"
	).toString().length > 0);
});

test("polar wraps a row into a ring and back", () => {
	const row = rectPath({ x: 0, y: 0, width: 628.3185307179587, height: 20 });
	const ring = polarWarp(row, { tolerance: 0.01 });

	close(Math.abs(area(ring)), Math.PI * (110 ** 2 - 90 ** 2), 5);

	const bar = rectPath({ x: 0, y: 0, width: 100, height: 20 });

	const arc = polarWarp(
		bar,
		{
			center: { x: 0, y: 0 },
			innerRadius: 50,
			outerRadius: 70,
			startAngle: 0,
			sweep: 90
		}
	);

	const back = fromPolar(
		arc,
		{
			center: { x: 0, y: 0 },
			bounds: { x: 0, y: 0, width: 100, height: 20 },
			innerRadius: 50,
			outerRadius: 70,
			startAngle: 0,
			sweep: 90
		}
	);

	assert.ok(deviation(back, bar).max < 0.2);
});

test("free-form deformation pulls smoothly", () => {
	const lat = latticeGrid({ x: 0, y: 0, width: 100, height: 100 }, 3, 3);

	lat[ 1 ][ 1 ] = {
		x: 50,
		y: 20
	};

	const r = freeFormDeform(glyph, lat);

	assert.ok(deviation(r, glyph).max > 5);
	assert.throws(() => freeFormDeform(glyph, [ [ { x: 0, y: 0 } ] ]));

	const mesh = latticeGrid({ x: 0, y: 0, width: 100, height: 100 }, 3, 3);

	mesh[ 1 ][ 1 ] = {
		x: 60,
		y: 50
	};

	// Mesh warps pass through their grid points.
	const m = meshWarp(
		"M0 50H100",
		mesh,
		{ bounds: { x: 0, y: 0, width: 100, height: 100 } }
	);

	assert.ok(nearestPoint(m, { x: 60, y: 50 })!.distance < 1e-6);
});

test("morph matches contours, points and holes", () => {
	const star = starPath(50, 50, 50, 20, 5);
	const m = morph(square, star);

	assert.equal(toPathData(m(0)), toPathData(square));
	assert.equal(toPathData(m(1)), toPathData(star));

	const mid = m(0.5);

	assert.ok(Math.abs(area(mid)) < 10000
		&& Math.abs(area(mid)) > Math.abs(area(star)));

	// A ring keeps its hole while turning into a disc with no hole: the hole
	// shrinks to a point.
	const ring = "M0 0H100V100H0Z M30 30V70H70V30Z";
	const r = morph(ring, ellipsePath(50, 50, 50));

	close(area(r(0.001)), 8400, 30);
	assert.equal(r(0.5).length, 2);
	close(area(r(0.999)), Math.PI * 2500, 30);

	// Start points line up: a rotated copy of the same contour morphs without
	// twisting.
	const rotated = "M100 0V100H0V0Z";
	const same = morph(square, rotated)(0.5);

	assert.ok(deviation(same, square).max < 1e-9);

	const steps = blend(square, star, 3);

	assert.equal(steps.length, 3);

	const areas = steps.map(p => Math.abs(area(p)));

	assert.ok(areas[ 0 ] > areas[ 1 ] && areas[ 1 ] > areas[ 2 ]);
	assert.equal(Transform.blend(square, star, 2).length, 2);
	assert.equal(
		Transform.morph("M0 0L10 0", "M0 0L0 10")(0.5).toString(),
		"M0 0L5 5"
	);
});
