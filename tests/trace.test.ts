/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { Trace } from "../src/index.js";
import {
	area,
	deviation,
	fillCurves,
	toCurvePath,
	toPathData,
	type CurvePath
} from "../src/geometry/index.js";
import {
	cleanSketch,
	detectShapes,
	distanceTransform,
	inkField,
	isoContours,
	otsu,
	polygonArea,
	quantize,
	silhouette,
	traceBitmap,
	traceCenterlines,
	traceColors
} from "../src/trace/index.js";
import { ellipsePath, starPath } from "../src/shape/index.js";
import { transformPath } from "../src/transform/index.js";
import { rasterize } from "./helpers/raster.js";
import type { Vector } from "../src/types.js";

const close = (
	a: number,
	b: number,
	tol: number,
	msg = ""
) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} ${msg}`);

const sides = (p: CurvePath) => p.reduce((s, c) => s + fillCurves(c).length, 0);
const black = [ 0, 0, 0 ] as const;
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;

function random(seed: number) {
	return () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;

		return seed / 2 ** 32;
	};
}

test("pixel input: channels, ink sources, otsu, distance transform", () => {
	assert.deepEqual(
		[
			...inkField({
				width: 2,
				height: 1,
				data: [ 0, 255 ],
				channels: 1
			}).data
		],
		[ 1, 0 ]
	);

	const rgb = {
		width: 2,
		height: 1,
		data: [ 255, 0, 0, 0, 0, 255 ],
		channels: 3 as const
	};

	assert.deepEqual(
		[ ...inkField(rgb, { color: [ 255, 0, 0 ] }).data ],
		[ 1, 0 ]
	);

	const rgba = {
		width: 2,
		height: 1,
		data: [ 0, 0, 0, 0, 0, 0, 0, 255 ]
	};

	assert.deepEqual(
		[ ...inkField(rgba).data ],
		[ 0, 1 ],
		"transparent black is no ink over white"
	);
	assert.deepEqual([ ...inkField(rgba, "alpha").data ], [ 0, 1 ]);
	assert.throws(() => inkField({ width: 4, height: 4, data: [ 1, 2 ] }));

	const t = otsu({
		width: 4,
		height: 1,
		data: new Float32Array([ 0.1, 0.15, 0.8, 0.9 ])
	});

	assert.ok(t > 0.15 && t < 0.8, `otsu ${t}`);

	const mask = new Uint8Array(7 * 7).fill(1);

	mask[ 0 ] = 0;

	const d = distanceTransform(mask, 7, 7);

	close(d[ 6 * 7 + 6 ], Math.hypot(6, 6), 1e-5);
	assert.equal(d[ 0 ], 0);
});

test(
	"iso contours: orientation, holes, sub-pixel accuracy, saddles, image edges",
	() => {
		const ring = isoContours(
			inkField(rasterize(
				40,
				40,
				[ { path: "M5 5H35V35H5Z M15 15V25H25V15Z", color: black } ]
			)),
			0.5
		);

		assert.deepEqual(
			ring.map(c => Math.sign(polygonArea(c))).sort(),
			[ -1, 1 ],
			"outer positive, hole negative"
		);

		const aa = isoContours(
			inkField(rasterize(
				60,
				60,
				[ { path: circle(30, 30, 22.3), color: black } ],
				{ ss: 8 }
			)),
			0.5
		);

		close(
			polygonArea(aa[ 0 ]),
			Math.PI * 22.3 ** 2,
			Math.PI * 22.3 ** 2 * 0.002,
			"anti-aliasing gives sub-pixel outlines"
		);
		assert.equal(
			isoContours(
				{ width: 2, height: 2, data: new Float32Array([ 1, 0, 0, 1 ]) },
				0.5
			).length,
			2
		);
		assert.equal(
			isoContours(
				{
					width: 2,
					height: 2,
					data: new Float32Array([ 1, 0.4, 0.4, 1 ])
				},
				0.5
			).length,
			1,
			"saddle joined by its mean"
		);
		assert.deepEqual(
			isoContours(
				{ width: 3, height: 3, data: new Float32Array(9) },
				0.5
			),
			[]
		);

		const full = isoContours(
			{ width: 3, height: 2, data: new Float32Array(6).fill(0.7) },
			0.2
		);

		close(
			polygonArea(full[ 0 ]),
			6,
			1e-12,
			"ink touching the edges is cut at the image edge, whatever the level"
		);
	}
);

test("traceBitmap: sharp corners, smooth curves, few anchors", () => {
	const square = traceBitmap(rasterize(
		100,
		100,
		[ { path: "M10 10H90V90H10Z M30 30V70H70V30Z", color: black } ]
	));

	assert.equal(
		toPathData(square),
		"M10 10L90 10L90 90L10 90ZM30 30L30 70L70 70L70 30Z",
		"pixel corners rebuilt exactly"
	);

	const disc = traceBitmap(rasterize(
		100,
		100,
		[ { path: circle(50, 50, 40), color: black } ]
	));

	assert.ok(deviation(disc, ellipsePath(50, 50, 40)).max < 0.6);
	assert.ok(sides(disc) <= 6, `${sides(disc)} curves for a circle`);

	const star = transformPath(
		starPath(0, 0, 45, 18, 5),
		{
			a: Math.cos(0.3),
			b: Math.sin(0.3),
			c: -Math.sin(0.3),
			d: Math.cos(0.3),
			e: 50,
			f: 52
		}
	);

	const s = traceBitmap(rasterize(
		100,
		100,
		[ { path: star, color: black } ]
	));

	assert.ok(
		deviation(s, star).max < 0.6,
		`star deviation ${deviation(s, star).max}`
	);
	assert.equal(sides(s), 10, "one line per side");

	const glyph = "M20 90C20 40 40 10 60 10S100 40 100 90H80C80 60 70 30 60 30S40 60 40 90Z";

	const g = traceBitmap(rasterize(
		120,
		100,
		[ { path: glyph, color: black } ],
		{ ss: 6 }
	));

	assert.ok(
		deviation(g, glyph).max < 0.7,
		`glyph deviation ${deviation(g, glyph).max}`
	);
	assert.ok(sides(g) <= 16, `${sides(g)} curves`);
});

test("traceBitmap: speckles, thresholds, invert, transparency", () => {
	const img = rasterize(
		60,
		60,
		[
			{ path: "M10 10H50V50H10Z", color: black },
			{ path: "M2 2H3V3H2Z", color: black },
			{ path: "M30 30H31V31H30Z", color: [ 255, 255, 255 ] }
		]
	);

	assert.equal(traceBitmap(img).length, 1, "a dot and a pinhole removed");
	assert.equal(traceBitmap(img, { minArea: 0 }).length, 3);

	const grey = rasterize(
		40,
		40,
		[
			{ path: "M0 0H40V40H0Z", color: [ 200, 200, 200 ] },
			{ path: "M10 10H30V30H10Z", color: [ 120, 120, 120 ] }
		]
	);

	assert.equal(
		traceBitmap(grey).length,
		1,
		"only the darker square is above the default level"
	);
	close(
		area(traceBitmap(grey, { threshold: "otsu" })),
		400,
		0.5,
		"the level sits midway between the two greys"
	);
	close(
		area(traceBitmap(grey, { threshold: "otsu", invert: true })),
		1600 - 400,
		0.5
	);

	const clear = rasterize(
		40,
		40,
		[ { path: circle(20, 20, 12), color: [ 255, 255, 255 ] } ],
		{ background: [ 0, 0, 0, 0 ] }
	);

	close(area(traceBitmap(clear, { source: "alpha" })), Math.PI * 144, 4);
	assert.equal(
		traceBitmap(clear).length,
		0,
		"white on transparent has no luminance ink"
	);
});

test("shapes option and detectShapes return exact primitives", () => {
	const img = rasterize(200, 120, [
		{ path: circle(40, 40, 30), color: black },
		{ path: "M90 15H150V65H90Z", color: black },
		{ path: "M20 110L50 80L80 110Z", color: black },
		{
			path: transformPath(
				ellipsePath(0, 0, 25, 12),
				{
					a: Math.cos(0.5),
					b: Math.sin(0.5),
					c: -Math.sin(0.5),
					d: Math.cos(0.5),
					e: 150,
					f: 95
				}
			),
			color: black
		}
	], { ss: 6 });

	const found = detectShapes(img);

	assert.deepEqual(
		found.map(s => s.primitive.kind).sort(),
		[ "ellipse", "ellipse", "polygon", "rect" ]
	);

	const c = found.find(s => s.primitive.kind === "ellipse"
		&& s.primitive.rx === s.primitive.ry)!.primitive as {
			center: Vector;
			rx: number;
		};

	close(c.center.x, 40, 0.1);
	close(c.center.y, 40, 0.1);
	close(c.rx, 30, 0.15);

	const r = found.find(s => s.primitive.kind === "rect")!.primitive as {
		width: number;
		height: number;
		rotation: number;
	};

	assert.deepEqual(
		[ r.width, r.height, r.rotation ].map(v => Math.round(v * 10) / 10),
		[ 60, 50, 0 ]
	);

	const e = found.find(s => s.primitive.kind === "ellipse"
		&& s.primitive.rx !== s.primitive.ry)!.primitive as {
			rx: number;
			ry: number;
			rotation: number;
		};

	close(e.rx, 25, 0.3);
	close(e.ry, 12, 0.3);
	close(e.rotation, 0.5, 0.02);
	assert.equal(
		(found.find(s => s.primitive.kind === "polygon")!.primitive as {
			points: Vector[];
		}).points.length,
		3
	);

	const traced = traceBitmap(img, { shapes: true });

	assert.ok(
		toCurvePath(traced).some(k => k.curves.some(cu => cu.arc)),
		"circles come back as true arcs"
	);

	const ring = detectShapes(rasterize(
		80,
		80,
		[
			{
				path: circle(40, 40, 30) + circle(40, 40, 15),
				color: black,
				fillRule: "evenodd"
			}
		]
	));

	assert.deepEqual(ring.map(s => s.hole).sort(), [ false, true ]);
});

test("traceColors: palette, stacking without gaps, separate layers", () => {
	const img = rasterize(100, 100, [
		{ path: "M0 0H100V100H0Z", color: [ 240, 240, 230 ] },
		{ path: circle(50, 50, 40), color: [ 200, 30, 30 ] },
		{ path: "M30 30H70V70H30Z", color: [ 20, 60, 200 ] }
	]);

	assert.equal(quantize(img, { colors: 3 }).palette.length, 3);

	const layers = traceColors(img, { colors: 3 });

	assert.deepEqual(
		layers.map(l => l.color),
		[ "#f0efe5", "#c82020", "#143cc8" ],
		"most pixels first"
	);
	close(
		area(layers[ 0 ].path),
		10000,
		1e-9,
		"the bottom layer covers everything"
	);
	close(
		area(layers[ 1 ].path),
		Math.PI * 1600,
		25,
		"a stacked layer covers the layers above it"
	);
	close(area(layers[ 2 ].path), 1600, 2);

	const separate = traceColors(img, { colors: 3, mode: "separate" });

	close(
		area(separate[ 1 ].path),
		Math.PI * 1600 - 1600,
		30,
		"a separate layer has a hole for the colour above"
	);
	assert.equal(
		traceColors(img, { colors: 3, dropBackground: true }).length,
		2
	);
	assert.deepEqual(
		Trace.colors(
			img,
			{ palette: [ [ 255, 255, 255 ], [ 0, 0, 255 ] ] }
		).map(l => l.color),
		[ "#ffffff", "#0000ff" ]
	);
});

test("silhouette: transparency or border colour, holes optional", () => {
	const subject = "M20 20H80V80H20Z M40 40V60H60V40Z";

	const opaque = rasterize(
		100,
		100,
		[
			{ path: "M0 0H100V100H0Z", color: [ 30, 160, 60 ] },
			{ path: subject, color: [ 250, 200, 0 ] }
		]
	);

	close(area(silhouette(opaque)), 3600, 1e-9, "solid by default");
	close(area(silhouette(opaque, { holes: true })), 3200, 1e-9);

	const clear = rasterize(
		100,
		100,
		[
			{ path: subject, color: [ 255, 255, 255 ] },
			{ path: "M85 85H95V95H85Z", color: [ 255, 255, 255 ] }
		],
		{ background: [ 0, 0, 0, 0 ] }
	);

	close(area(silhouette(clear)), 3600 + 100, 1e-9);
	close(area(silhouette(clear, { largest: true })), 3600, 1e-9);
});

test(
	"centerlines: junctions shared, widths measured, spurs pruned, loops closed",
	() => {
		const cross = traceCenterlines(rasterize(
			100,
			100,
			[ { path: "M10 48H90V52H10Z M48 10H52V90H48Z", color: black } ]
		));

		assert.equal(cross.path.length, 4);
		close(cross.width, 4, 0.1);

		for (const c of cross.path) {
			const ends = [
				c.curves[ 0 ].p0,
				c.curves[ c.curves.length - 1 ].p3
			];

			assert.ok(
				ends.some(p => p.x === 50 && p.y === 50),
				"every arm reaches the exact junction"
			);
		}

		const ring = traceCenterlines(rasterize(
			100,
			100,
			[
				{
					path: circle(50, 50, 33) + circle(50, 50, 27),
					color: black,
					fillRule: "evenodd"
				}
			],
			{ ss: 6 }
		));

		assert.equal(ring.path.length, 1);
		assert.ok(ring.path[ 0 ].closed);
		assert.ok(deviation(ring.path, ellipsePath(50, 50, 30)).max < 0.5);
		close(ring.width, 6, 0.3);

		const diag = traceCenterlines(rasterize(
			100,
			100,
			[ { path: "M10 14L14 10L90 86L86 90Z", color: black } ],
			{ ss: 6 }
		));

		assert.equal(
			diag.path.length,
			1,
			"an even-width diagonal survives thinning"
		);
		assert.ok(
			deviation(diag.path, "M14 14L86 86").max < 2.5,
			`diagonal ${deviation(diag.path, "M14 14L86 86").max}`
		);
		close(diag.width, 4 * Math.SQRT2, 0.3);
	}
);

test("cleanSketch: lines, circles, rectangles, polygons, curves", () => {
	const r = random(17);
	const jitter = () => (r() - 0.5) * 3;

	const noisyLine = Array.from(
		{ length: 40 },
		(_, i) => ({ x: 10 + i * 5 + jitter(), y: 50 + i * 0.3 + jitter() })
	);

	const ring = Array.from(
		{ length: 80 },
		(_, i) => ({
			x: 100 + 60 * Math.cos((i / 80) * 2.1 * Math.PI) + jitter(),
			y: 100 + 60 * Math.sin((i / 80) * 2.1 * Math.PI) + jitter()
		})
	);

	const box: Vector[] = [];

	for (const [ a, b ] of [
		[ [ 0, 0 ], [ 120, 2 ] ],
		[ [ 120, 2 ], [ 121, 80 ] ],
		[ [ 121, 80 ], [ 1, 79 ] ],
		[ [ 1, 79 ], [ 2, 3 ] ]
	]) {
		for (let k = 0; k < 20; k++) {
			box.push({
				x: a[ 0 ] + ((b[ 0 ] - a[ 0 ]) * k) / 20 + jitter(),
				y: a[ 1 ] + ((b[ 1 ] - a[ 1 ]) * k) / 20 + jitter()
			});
		}
	}

	const tri: Vector[] = [];

	for (const [ a, b ] of [
		[ [ 0, 100 ], [ 50, 10 ] ],
		[ [ 50, 10 ], [ 100, 100 ] ],
		[ [ 100, 100 ], [ 0, 100 ] ]
	]) {
		for (let k = 0; k < 25; k++) {
			tri.push({
				x: a[ 0 ] + ((b[ 0 ] - a[ 0 ]) * k) / 25 + jitter(),
				y: a[ 1 ] + ((b[ 1 ] - a[ 1 ]) * k) / 25 + jitter()
			});
		}
	}

	tri.push({ x: 1, y: 99 });

	const squiggle = Array.from(
		{ length: 60 },
		(_, i) => ({ x: i * 4, y: 40 * Math.sin(i / 6) })
	);

	const out = cleanSketch([ noisyLine, ring, box, tri, squiggle ]);

	assert.deepEqual(
		out.map(s => s.kind),
		[ "line", "ellipse", "rect", "polygon", "curve" ]
	);

	const line = out[ 0 ].path[ 0 ].curves[ 0 ];

	assert.ok(line.line);
	close(
		line.p0.y,
		line.p3.y,
		1e-9,
		"a 3.4° line snaps to horizontal (within 4°)"
	);

	const tilted = cleanSketch(
		[ noisyLine ],
		{ snapTolerance: 2 }
	)[ 0 ].path[ 0 ].curves[ 0 ];

	assert.ok(
		Math.abs(tilted.p0.y - tilted.p3.y) > 5,
		"outside the snap tolerance the angle is kept"
	);

	const e = out[ 1 ].primitive as { rx: number; ry: number };

	assert.equal(e.rx, e.ry, "a round loop becomes a circle");
	close(e.rx, 60, 3);
	assert.equal(
		(out[ 2 ].primitive as { rotation: number }).rotation,
		0,
		"a hand-drawn box is straightened"
	);
	assert.equal((out[ 3 ].primitive as { points: Vector[] }).points.length, 3);
	assert.equal(Trace.sketch([ [ { x: 0, y: 0 } ] ]).length, 0);
});

test("tracing a large image stays fast", () => {
	const r = random(3);

	const layers = Array.from(
		{ length: 40 },
		() => ({
			path: circle(20 + r() * 360, 20 + r() * 360, 4 + r() * 20),
			color: black
		})
	);

	const img = rasterize(400, 400, layers, { ss: 1 });
	const t0 = performance.now();
	const p = traceBitmap(img);
	const ms = performance.now() - t0;

	assert.ok(p.length > 0);
	assert.ok(ms < 3000, `${ms} ms`);
});
