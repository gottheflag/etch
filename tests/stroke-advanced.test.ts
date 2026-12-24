/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Path, Stroke, Transform } from "../src/index.js";
import {
	area,
	bounds,
	curveLength,
	deviation,
	nearestPoint,
	pointAt,
	toCurvePath,
	toPathData,
	type CurvePath
} from "../src/geometry/index.js";
import {
	alignedStroke,
	brushAlongPath,
	morphProfile,
	nonScalingStroke,
	outlineStroke,
	patternAlongPath,
	pressureProfile,
	variableStroke,
	widthAt
} from "../src/stroke/index.js";
import { transformPath, warpPath } from "../src/transform/index.js";
import { removeOverlaps } from "../src/pathfinder/index.js";
import { ellipsePath } from "../src/shape/index.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

/**
 * Largest |distance to the path − expected| over the outline's boundary
 * samples.
 */
function minkowskiError(
	outline: CurvePath,
	path: string,
	half: number
): number {
	const p = toCurvePath(path);
	let worst = 0;

	for (const c of outline) {
		for (const s of c.curves) {
			for (let t = 0; t <= 1; t += 0.1) {
				worst = Math.max(
					worst,
					Math.abs(nearestPoint(p, pointAt(s, t))!.distance - half)
				);
			}
		}
	}

	return worst;
}

test("variable stroke: exact pieces for lines and arcs, joins and caps", () => {
	assert.equal(
		toPathData(variableStroke("M0 0H100", { width: 10 })),
		"M100 5L0 5L0 -5L100 -5Z"
	);
	assert.equal(
		toPathData(variableStroke(ellipsePath(0, 0, 50), { width: 10 })),
		"M-55 0A55 55 0 1 1 0 55A55 55 0 0 1 -55 0ZM0 -45A45 45 0 1 0 45 0A45 45 0 0 0 0 -45Z"
	);
	close(
		area(variableStroke(
			"M0 0H100",
			{ width: 10, startCap: "round", endCap: "round" }
		)),
		1000 + Math.PI * 25,
		1e-9
	);
	close(
		area(variableStroke(
			"M0 0H100",
			{ width: 10, startCap: "square", endCap: "square" }
		)),
		1100,
		1e-9
	);
	close(
		area(variableStroke("M0 0H100V100", { width: 10, join: "round" })),
		2000 - 25 + (Math.PI * 25) / 4,
		1e-9
	);
	close(
		area(variableStroke("M0 0H100V100", { width: 10, join: "miter" })),
		2000,
		1e-9
	);
	close(
		area(variableStroke("M0 0H100V100", { width: 10, join: "bevel" })),
		2000 - 12.5,
		1e-9
	);
	close(
		area(variableStroke(
			"M0 0H100",
			{
				width: [ { at: 0, width: 0 }, { at: 1, width: 10 } ],
				interpolation: "linear"
			}
		)),
		500,
		1e-9,
		"a linear taper is a triangle"
	);
});

test(
	"variable stroke follows the true offset distance on curves, also where it folds",
	() => {
		for (const d of [
			"M0 0C40 -60 80 60 120 0",
			"M0 0C100 0 0 30 100 30"
		]) {
			const out = variableStroke(
				d,
				{ width: 16, join: "round", startCap: "round", endCap: "round" }
			);

			const err = minkowskiError(out, d, 8);

			assert.ok(err <= 16 / 200 + 1e-6, `${d}: off by ${err}`);

			const core = removeOverlaps(toCurvePath(outlineStroke(
				d,
				{ width: 16, join: "round", cap: "round" }
			).segments));

			close(area(out), area(core), area(core) * 2e-3, d);
		}
	}
);

test("width profiles: smooth interpolation never overshoots, asymmetric sides, pressure and morphing", () => {
	const stops = [
		{ at: 0, width: 2 },
		{ at: 0.3, width: 20 },
		{ at: 0.35, width: 4 },
		{ at: 1, width: 4 }
	];

	for (let i = 0; i <= 200; i++) {
		const [ l, r ] = widthAt(stops, i / 200);

		assert.ok(l + r >= 2 - 1e-12 && l + r <= 20 + 1e-12);
	}

	// Left and right as seen on screen: travelling +x, the left is −y.
	const box = bounds(variableStroke(
		"M0 0H100",
		{ width: [ { at: 0, width: 10, left: 8, right: 2 } ] }
	))!;

	assert.deepEqual([ box.y, box.y + box.height ], [ -8, 2 ]);

	const profile = pressureProfile(
		[
			{ x: 0, y: 0, pressure: 0 },
			{ x: 10, y: 0, pressure: 1 },
			{ x: 30, y: 0, pressure: 0.5 }
		],
		{ minWidth: 1, maxWidth: 11, smoothing: 0 }
	);

	assert.deepEqual(
		profile.map(s => [ Math.round(s.at * 1000) / 1000, s.width ]),
		[ [ 0, 1 ], [ 0.333, 11 ], [ 1, 6 ] ]
	);

	const half = morphProfile(
		4,
		[ { at: 0, width: 0 }, { at: 1, width: 20 } ],
		0.5,
		"linear"
	);

	assert.deepEqual(half(0.5), [ 3.5, 3.5 ]);
});

test("custom caps and the miter-clip join", () => {
	const arrow = variableStroke(
		"M0 0H100",
		{ width: 4, endCap: { shape: "M0 -1L1.5 0L0 1Z" } }
	);

	close(area(arrow), 400 + 0.5 * 8 * 6 - 0, 1e-9);
	assert.equal(bounds(arrow)!.x + bounds(arrow)!.width, 106);

	const corner = "M0 0H100V100";

	const a = (join: "miter" | "bevel" | "miter-clip") => area(removeOverlaps(toCurvePath(outlineStroke(
		corner,
		{ width: 10, join, miterLimit: 1.2, precision: 15 }
	).segments)));

	assert.ok(
		a("bevel") < a("miter-clip") && a("miter-clip") < 2000 + 1e-9,
		`${a("bevel")} < ${a("miter-clip")} < 2000`
	);
	// Clipped 1.2 · 5 = 6 from the corner: the tip beyond (5√2 − 6)² is cut
	// off.
	close(a("miter-clip"), 2000 - (5 * Math.SQRT2 - 6) ** 2, 1e-9);
	close(
		area(variableStroke(
			corner,
			{ width: 10, join: "miter-clip", miterLimit: 1.2 }
		)),
		2000 - (5 * Math.SQRT2 - 6) ** 2,
		1e-9
	);
});

test("stroke alignment: inside, outside, left, right", () => {
	const sq = "M0 0H100V100H0Z";

	close(
		area(alignedStroke(sq, { width: 10, align: "inside" })),
		10000 - 6400,
		1e-9
	);
	close(
		area(alignedStroke(sq, { width: 10, align: "outside" })),
		14400 - 10000,
		1e-9
	);
	close(
		area(alignedStroke(sq, { width: 10, align: "outside", join: "round" })),
		4000 + Math.PI * 100,
		1e-9
	);
	close(
		area(alignedStroke(
			ellipsePath(0, 0, 50),
			{ width: 10, align: "inside" }
		)),
		Math.PI * (2500 - 1600),
		1e-9
	);
	assert.equal(
		toPathData(alignedStroke("M0 0H100", { width: 10, align: "left" })),
		"M100 0L0 0L0 -10L100 -10Z"
	);
	assert.equal(
		toPathData(alignedStroke("M0 0H100", { width: 10, align: "right" })),
		"M100 10L0 10L0 0L100 0Z"
	);
	close(
		area(alignedStroke("M0 0H100", { width: 10, align: "inside" })),
		1000,
		1e-9,
		"open paths are stroked centred"
	);
});

test("non-scaling strokes keep their width on screen", () => {
	const m = {
		a: 10,
		b: 0,
		c: 0,
		d: 2,
		e: 5,
		f: 5
	};

	const out = nonScalingStroke("M0 0H10V10", m, { width: 4 });
	const screen = transformPath(out, m);

	close(
		Math.abs(area(screen)),
		Math.abs(area(removeOverlaps(toCurvePath(outlineStroke(
			transformPath("M0 0H10V10", m),
			{ width: 4 }
		).segments)))),
		1e-6
	);
	assert.equal(
		Stroke.nonScaling("M0 0H10", m, { width: 4 }).toString(),
		"M10 1L0 1L0 -1L10 -1Z",
		"4 on screen is ±1 under a vertical scale of 2"
	);
});

test("brush and pattern along a path", () => {
	const arc = "M0 0A50 50 0 0 1 100 0";
	const bent = brushAlongPath(arc, "M0 0H10V4H0Z", { width: 4 });

	close(
		Math.abs(area(bent)),
		Math.PI * 50 * 4,
		Math.PI * 50 * 4 * 2e-3,
		"a rectangle bent along a half circle"
	);
	assert.ok(bent[ 0 ]!.curves.some(c => !c.line), "bent brushes stay curves");

	const tiles = patternAlongPath("M0 0H100", "M0 0H10V10H0Z", { gap: 5 });

	assert.equal(tiles.length, 7);
	assert.equal(
		toPathData([ tiles[ 0 ]! ]),
		"M0 -5L10 -5L10 5L0 5Z",
		"tiles stay upright for a left-to-right path"
	);

	const stretched = patternAlongPath(
		"M0 0H100",
		"M0 0H10V10H0Z",
		{ gap: 0, fit: "stretch" }
	);

	assert.equal(stretched.length, 10);
	close(stretched.reduce((s, c) => s + Math.abs(area([ c ])), 0), 1000, 1e-9);

	const around = patternAlongPath(
		ellipsePath(0, 0, 50),
		"M0 0H8V4H0Z",
		{ gap: 2, bend: true }
	);

	assert.ok(around.length >= 30);
	assert.equal(
		Stroke.pattern(
			"M0 0V100",
			"M0 0H10V10H0Z",
			{ rotate: false, fit: "none", gap: 80 }
		).toString(),
		"M-5 0L5 0L5 10L-5 10ZM-5 90L5 90L5 100L-5 100Z"
	);
});

test("warp keeps curves and stays within tolerance of the exact image", () => {
	const d = "M0 0C30 40 70 -40 100 0L100 50L0 50Z";

	const affine = {
		a: 1.5,
		b: 0.2,
		c: -0.3,
		d: 0.8,
		e: 10,
		f: -4
	};

	assert.ok(deviation(
		warpPath(
			d,
			p => ({
				x: affine.a * p.x + affine.c * p.y + affine.e,
				y: affine.b * p.x + affine.d * p.y + affine.f
			})
		),
		transformPath(d, affine)
	).max < 1e-6);
	assert.ok(
		warpPath(
			"M0 0H100",
			p => ({ x: p.x * 2, y: p.y })
		)[ 0 ]!.curves[ 0 ]!.line,
		"straight under a linear map stays a line"
	);

	const wave = (p: { x: number; y: number }) => ({
		x: p.x,
		y: p.y + 10 * Math.sin(p.x / 15)
	});

	const warped = warpPath(d, wave, { tolerance: 0.05 });
	const source = toCurvePath(d);
	let worst = 0;

	for (const c of source) {
		for (const s of c.curves) {
			for (let t = 0; t <= 1; t += 0.01) {
				const q = wave(pointAt(s, t));

				worst = Math.max(worst, nearestPoint(warped, q)!.distance);
			}
		}
	}

	assert.ok(worst <= 0.05 + 1e-9, `off by ${worst}`);
	assert.ok(
		Transform.warp(d, wave).toCurves()[ 0 ]!.curves.length < 80,
		"few curves, not a polyline"
	);
	close(
		curveLength(Path.parse("M0 0H10").toCurves()[ 0 ]!.curves[ 0 ]!),
		10,
		0
	);
});

test(
	"clean outlines keep the exact offset distance on random strokes (fuzz)",
	() => {
		let s = 42;
		const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);

		for (let k = 0; k < 30; k++) {
			const n = 1 + Math.floor(r() * 4);
			let d = `M${(r() * 100).toFixed(2)} ${(r() * 100).toFixed(2)}`;

			for (let i = 0; i < n; i++) {
				d += r() < 0.3
					? ` L${(r() * 100).toFixed(2)} ${(r() * 100).toFixed(2)}`
					: ` C${Array.from({ length: 6 }, () => (r() * 100).toFixed(2)).join(" ")}`;
			}

			const w = 2 + r() * 30;

			const out = toCurvePath(outlineStroke(
				d,
				{
					width: w,
					join: "round",
					cap: "round",
					clean: true,
					precision: 12
				}
			).segments);

			const err = minkowskiError(out, d, w / 2);

			assert.ok(err <= (w / 200) * 1.5, `${d} w=${w}: off by ${err}`);
		}
	}
);
