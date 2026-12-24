/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Micro-benchmarks for the hot paths. Prints the median time per operation.
 *
 * Run: `pnpm bench` (set `ROUNDS` to change the number of rounds).
 */

import { Path } from "../src/path/path.js";
import {
	divide,
	intersect,
	removeOverlaps,
	subtract,
	unite
} from "../src/pathfinder/index.js";
import { outlineStroke } from "../src/stroke/index.js";
import { intersections } from "../src/geometry/index.js";
import { simplify, fitCurve } from "../src/edit/index.js";
import { circlePath, starPath, rectPath } from "../src/shape/index.js";
import {
	toPathData,
	delaunay,
	triangulate,
	medialAxis
} from "../src/geometry/index.js";
import { wave, morph } from "../src/transform/index.js";
import {
	traceBitmap,
	traceColors,
	traceCenterlines
} from "../src/trace/index.js";
import { rasterize } from "../tests/helpers/raster.js";

const rounds = Number(process.env.ROUNDS ?? 7);

function bench(name: string, fn: () => unknown, inner = 1): void {
	for (let i = 0; i < 2; i++) {
		fn();
	}

	const times: number[] = [];

	for (let r = 0; r < rounds; r++) {
		const t = performance.now();

		for (let i = 0; i < inner; i++) {
			fn();
		}

		times.push((performance.now() - t) / inner);
	}

	times.sort((a, b) => a - b);
	// Median, and the fastest round (least disturbed by other load: compare
	// this one across commits).
	console.log(`${name.padEnd(40)} ${times[ times.length >> 1 ]!.toFixed(3).padStart(9)} ms   min ${times[ 0 ]!.toFixed(3).padStart(9)} ms`);
}

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const blob = (cx: number, cy: number, r: number, n: number) => {
	let d = "";

	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2;
		const b = ((i + 0.5) / n) * Math.PI * 2;
		const c = ((i + 1) / n) * Math.PI * 2;
		const rr = () => r * (0.7 + rnd() * 0.6);
		const p = (ang: number, rad: number) => `${(cx + Math.cos(ang) * rad).toFixed(3)} ${(cy + Math.sin(ang) * rad).toFixed(3)}`;

		d += i === 0 ? `M${p(a, rr())}` : "";
		d += ` Q${p(b, rr())} ${p(c, rr())}`;
	}

	return d + "Z";
};

const blobs = Array.from(
	{ length: 12 },
	(_, i) => blob(50 + (i % 4) * 30, 50 + Math.floor(i / 4) * 30, 35, 12)
);

const rect = toPathData(rectPath({
	x: 0,
	y: 0,
	width: 200,
	height: 120,
	radius: 10
}));

const circle = toPathData(circlePath(100, 60, 40));
const star = toPathData(starPath(100, 100, 90, 40, 12));

const wiggle = "M0 50 " + Array.from(
	{ length: 60 },
	(_, i) => `C${i * 10 + 3} ${i % 2 ? 0 : 100} ${i * 10 + 7} ${i % 2 ? 0 : 100} ${i * 10 + 10} 50`
).join(" ");

const samples = Array.from(
	{ length: 400 },
	(_, i) => ({ x: i, y: Math.sin(i / 15) * 40 + (rnd() - 0.5) * 0.8 })
);

bench("parse Path (wiggle, 60 cubics)", () => Path.parse(wiggle).toCurves());

bench("unite 2 blobs", () => unite([ blobs[ 0 ]!, blobs[ 1 ]! ]));

bench("unite 12 blobs", () => unite(blobs));

bench("intersect rect ∩ star", () => intersect([ rect, star ]));

bench("rect minus circle", () => subtract(rect, circle));

bench("divide 6 blobs", () => divide(blobs.slice(0, 6)));

bench(
	"removeOverlaps star (self-crossing)",
	() => removeOverlaps("M50 0L79.4 90.5L2.4 34.5H97.6L20.6 90.5Z")
);

bench(
	"intersections wiggle × wiggle",
	() => intersections(wiggle, "M0 40 L600 60")
);

bench(
	"outlineStroke wiggle w=6 round",
	() => outlineStroke(wiggle, { width: 6, join: "round", cap: "round" })
);

bench(
	"outlineStroke wiggle clean",
	() => outlineStroke(wiggle, { width: 6, clean: true })
);

bench("simplify wiggle", () => simplify(wiggle, { tolerance: 0.5 }));

bench("fitCurve 400 noisy samples", () => fitCurve(samples, { tolerance: 1 }));

const cloud = Array.from(
	{ length: 2000 },
	(_, i) => ({
		x: Math.sin(i * 12.9898) * 43758.5453 % 500,
		y: Math.sin(i * 78.233) * 43758.5453 % 500
	})
);

bench("delaunay 2000 points", () => delaunay(cloud));

bench("triangulate blob", () => triangulate(blobs[ 0 ]!));

bench("medialAxis blob", () => medialAxis(blobs[ 0 ]!));

bench("wave wiggle", () => wave(wiggle, { amplitude: 8, wavelength: 40 }));

bench("morph rect → star (prepare + 1 frame)", () => morph(rect, star)(0.5));

const disc = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;

const scan = rasterize(
	400,
	400,
	Array.from(
		{ length: 30 },
		(_, i) => ({
			path: disc(
				30 + (i * 97) % 340,
				30 + (i * 61) % 340,
				6 + (i * 7) % 20
			),
			color: [ 0, 0, 0 ] as const
		})
	),
	{ ss: 1 }
);

const poster = rasterize(
	200,
	200,
	[
		{ path: "M0 0H200V200H0Z", color: [ 240, 236, 222 ] as const },
		{ path: disc(100, 90, 70), color: [ 214, 40, 57 ] as const },
		{ path: "M60 50H140V130H60Z", color: [ 29, 53, 87 ] as const }
	],
	{ ss: 2 }
);

const lineArt = rasterize(
	300,
	300,
	[
		{
			path: "M20 148H280V152H20Z M148 20H152V280H148Z",
			color: [ 0, 0, 0 ] as const
		},
		{
			path: disc(150, 150, 100) + disc(150, 150, 96),
			color: [ 0, 0, 0 ] as const,
			fillRule: "evenodd"
		}
	],
	{ ss: 2 }
);

bench("traceBitmap 400×400, 30 discs", () => traceBitmap(scan));

bench(
	"traceColors 200×200, 3 colours",
	() => traceColors(poster, { colors: 3 })
);

bench("traceCenterlines 300×300 line art", () => traceCenterlines(lineArt));
