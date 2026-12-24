/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Checks that the high-level API stays tree-shakeable.
 *
 * Each case bundles a tiny consumer with esbuild and looks for marker
 * functions that only exist in one module.
 *
 * What is guaranteed, and checked here:
 *
 * - Namespaces you don't use are dropped: using `Geometry` never pulls in
 *   `Stroke`, `Pathfinder`, `Edit`, ...
 * - Imports from subpaths (`@gottheflag/etch/geometry`) are tree-shaken per
 *   function.
 *
 * Within a namespace you do use, bundlers differ: esbuild keeps every
 * function of a namespace that reaches it through `export * as`, while
 * Rollup and webpack can drop unused members. Code that needs per-function
 * tree-shaking under esbuild imports from the subpaths.
 *
 * Each case also has a size budget (minified and gzipped, about 15 % above
 * its size when the budget was set), so growth is a decision, not an accident.
 *
 * Run: `pnpm test:treeshake`
 */

import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../src/", import.meta.url));

/** One function that exists only in each module. */
const MARKERS = {
	stroke: "outlineStroke",
	pathfinder: "divide",
	edit: "convertAnchor",
	transform: "decomposeMatrix",
	shape: "spiralPath",
	layout: "distributeBoxes",
	svg: "parseTree",
	intersections: "selfIntersectCurve",
	trace: "isoContours",
	effect: "lowPoly"
} as const;

type Marker = keyof typeof MARKERS;

interface Case {
	name: string;
	code: string;
	present: Marker[];
	absent: Marker[];
	/**
	 * Largest acceptable size, KB minified and gzipped (about 15 % above the
	 * size when set).
	 */
	budget: number;
}

const CASES: Case[] = [
	{
		name: "Path only",
		code: `import { Path } from "etch"; console.log(Path.parse("M0 0 L1 1").contours);`,
		present: [],
		absent: [
			"stroke",
			"pathfinder",
			"edit",
			"transform",
			"shape",
			"layout",
			"svg",
			"intersections",
			"trace",
			"effect"
		],
		budget: 6.5
	},
	{
		name: "Geometry.bounds",
		code: `import { Geometry, Path } from "etch"; console.log(Geometry.bounds(Path.parse("M0 0 L1 1")));`,
		present: [],
		absent: [
			"stroke",
			"pathfinder",
			"edit",
			"transform",
			"shape",
			"layout",
			"svg",
			"trace",
			"effect"
		],
		budget: 30
	},
	{
		name: "Transform.rotate",
		code: `import { Transform } from "etch"; console.log(Transform.rotate("M0 0 L1 1", 45));`,
		present: [],
		absent: [
			"stroke",
			"pathfinder",
			"edit",
			"shape",
			"layout",
			"svg",
			"intersections",
			"trace",
			"effect"
		],
		budget: 19
	},
	{
		name: "Pathfinder.unite",
		code: `import { Pathfinder } from "etch"; console.log(Pathfinder.unite([ "M0 0 H2 V2 H0 Z", "M1 1 H3 V3 H1 Z" ]));`,
		present: [ "intersections" ],
		absent: [
			"stroke",
			"edit",
			"transform",
			"shape",
			"layout",
			"svg",
			"trace",
			"effect"
		],
		budget: 24
	},
	{
		name: "Stroke.outline",
		code: `import { Stroke } from "etch"; console.log(Stroke.outline("M0 0 L10 0", { width: 2 }));`,
		present: [ "stroke" ],
		absent: [
			"pathfinder",
			"edit",
			"transform",
			"shape",
			"layout",
			"trace",
			"effect"
		],
		budget: 36
	},
	{
		name: "SVG.extract",
		code: `import { SVG } from "etch"; console.log(SVG.extract("<svg viewBox='0 0 1 1'/>"));`,
		present: [],
		absent: [
			"stroke",
			"pathfinder",
			"edit",
			"transform",
			"shape",
			"layout",
			"intersections",
			"trace",
			"effect"
		],
		budget: 7.5
	},
	{
		name: "Trace.bitmap",
		code: `import { Trace } from "etch"; console.log(Trace.bitmap({ width: 1, height: 1, data: [ 0, 0, 0, 255 ] }));`,
		present: [ "trace" ],
		absent: [ "stroke", "pathfinder", "layout", "svg", "effect" ],
		budget: 25.5
	},
	{
		name: "Effect.zigZag",
		code: `import { Effect } from "etch"; console.log(Effect.zigZag("M0 0 L10 0", { size: 2 }));`,
		present: [ "effect" ],
		absent: [ "layout", "svg", "trace" ],
		budget: 43.5
	},
	{
		name: "subpath: hatch",
		code: `import { hatch } from "etch/effect"; console.log(hatch("M0 0 H10 V10 H0 Z", { spacing: 2 }));`,
		present: [ "intersections" ],
		absent: [ "stroke", "edit", "layout", "svg", "trace" ],
		budget: 16.5
	},
	{
		name: "subpath: bounds",
		code: `import { bounds } from "etch/geometry"; console.log(bounds("M0 0 L1 1"));`,
		present: [],
		absent: [
			"stroke",
			"pathfinder",
			"edit",
			"transform",
			"shape",
			"layout",
			"svg",
			"intersections",
			"trace",
			"effect"
		],
		budget: 4.5
	},
	{
		name: "subpath: tokenizePath",
		code: `import { tokenizePath, expandSegments } from "etch/path"; console.log(expandSegments(tokenizePath("M0 0 L1 1")));`,
		present: [],
		absent: [
			"stroke",
			"pathfinder",
			"edit",
			"transform",
			"shape",
			"layout",
			"svg",
			"intersections",
			"trace",
			"effect"
		],
		budget: 1
	}
];

async function bundle(code: string, minify = false): Promise<string> {
	const result = await build({
		stdin: { contents: code, resolveDir: root, loader: "ts" },
		bundle: true,
		write: false,
		format: "esm",
		platform: "neutral",
		minifySyntax: true,
		minify,
		treeShaking: true,
		logLevel: "silent",
		alias: {
			etch: root + "index.ts",
			"etch/path": root + "path/index.ts",
			"etch/geometry": root + "geometry/index.ts",
			"etch/effect": root + "effect/index.ts"
		}
	});

	return result.outputFiles[ 0 ]!.text;
}

const failures: string[] = [];

for (const c of CASES) {
	const output = await bundle(c.code);
	const has = (marker: Marker) => new RegExp(`function ${MARKERS[ marker ]}\\b`).test(output);
	const unexpected = c.absent.filter(has);
	const missing = c.present.filter(marker => !has(marker));
	// Size budget: minified and gzipped, as a consumer would ship it.
	const min = await bundle(c.code, true);
	const gz = gzipSync(min).length / 1024;
	const over = gz > c.budget;

	console.log(`${unexpected.length || missing.length || over ? "FAIL" : "ok  "} ${c.name.padEnd(24)} ${(output.length / 1024).toFixed(1).padStart(6)} KB  ${(min.length / 1024).toFixed(1).padStart(6)} KB min  ${gz.toFixed(1).padStart(5)} KB gzip (budget ${c.budget})`);

	if (over) {
		failures.push(`${c.name}: ${gz.toFixed(1)} KB gzip, over its ${c.budget} KB budget`);
	}

	for (const marker of unexpected) {
		failures.push(`${c.name}: includes ${MARKERS[ marker ]} (${marker})`);
	}

	for (const marker of missing) {
		failures.push(`${c.name}: missing ${MARKERS[ marker ]} (${marker})`);
	}
}

if (failures.length) {
	console.error(failures.join("\n"));
	process.exit(1);
}
