/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Raster-oracle check for the boolean operations.
 *
 * Each operand is rendered on its own (with its fill rule) by librsvg via
 * sharp, the expected coverage is computed pixel by pixel (OR / AND / AND-NOT
 * / XOR …), and compared with the rendered result. Anti-aliased edges are
 * excluded by thresholding at 50 % and eroding the mismatch map by one pixel:
 * whatever survives is a real geometric difference wider than ~2 px.
 *
 * Not part of `pnpm test`; run with:
 *
 *   SHARP_MODULE=/path/to/sharp tsx tests/visual/pathfinder.ts [sheet.png]
 */

import { createRequire } from "node:module";
import {
	unite,
	intersect,
	subtract,
	exclude,
	removeOverlaps,
	divide,
	trim
} from "../../src/pathfinder/index.js";
import {
	toPathData,
	type CurvePath,
	type FillRule
} from "../../src/geometry/index.js";
import { circle, randomShape, rng, star, blob } from "../helpers/random.js";

const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sharp: any = require(process.env.SHARP_MODULE ?? "sharp");

const CELL = 320;

type Op = "unite" | "intersect" | "subtract" | "exclude" | "removeOverlaps" | "divide" | "trim";

interface Case {
	name: string;
	op: Op;
	shapes: Array<{ d: string; fillRule: FillRule }>;
}

const pixel: Record<Op, (ins: boolean[]) => boolean> = {
	unite: i => i.some(Boolean),
	removeOverlaps: i => i[ 0 ],
	divide: i => i.some(Boolean),
	intersect: i => i.every(Boolean),
	subtract: i => i[ 0 ] && !i.slice(1).some(Boolean),
	trim: i => i.some(Boolean),
	exclude: i => i.filter(Boolean).length % 2 === 1
};

function compute(c: Case): CurvePath[] {
	const ops = c.shapes.map(s => ({ path: s.d, fillRule: s.fillRule }));

	switch (c.op) {
		case "unite": return [ unite(ops) ];
		case "intersect": return [ intersect(ops) ];
		case "subtract": return [ subtract(ops[ 0 ], ops.slice(1)) ];
		case "exclude": return [ exclude(ops) ];
		case "removeOverlaps": return [
			removeOverlaps(ops[ 0 ].path, { fillRule: ops[ 0 ].fillRule })
		];
		case "divide": return divide(ops).map(f => f.path);
		case "trim": return trim(ops);
	}
}

const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}" viewBox="-10 -10 120 120"><rect x="-10" y="-10" width="120" height="120" fill="#fff"/>${body}</svg>`;

async function mask(d: string, rule: FillRule): Promise<Uint8Array> {
	const buf = await sharp(Buffer.from(svg(`<path d="${d}" fill="#000" fill-rule="${rule}"/>`))).greyscale().raw().toBuffer();
	const out = new Uint8Array(CELL * CELL);

	for (let i = 0; i < out.length; i++) {
		out[ i ] = buf[ i ] < 128 ? 1 : 0;
	}

	return out;
}

function cases(): Case[] {
	const nz: FillRule = "nonzero";
	const eo: FillRule = "evenodd";
	const sq = (x: number, y: number, s: number) => `M${x} ${y}H${x + s}V${y + s}H${x}Z`;

	const list: Case[] = [
		{
			name: "squares unite",
			op: "unite",
			shapes: [
				{ d: sq(5, 5, 50), fillRule: nz },
				{ d: sq(30, 30, 60), fillRule: nz }
			]
		},
		{
			name: "circles intersect",
			op: "intersect",
			shapes: [
				{ d: circle(40, 50, 35), fillRule: nz },
				{ d: circle(62, 50, 35), fillRule: nz }
			]
		},
		{
			name: "ring subtract",
			op: "subtract",
			shapes: [
				{ d: circle(50, 50, 45), fillRule: nz },
				{ d: circle(50, 50, 25), fillRule: nz }
			]
		},
		{
			name: "star xor circle",
			op: "exclude",
			shapes: [
				{ d: star(50, 50, 48, 20, 7), fillRule: nz },
				{ d: circle(50, 50, 30), fillRule: nz }
			]
		},
		{
			name: "pentagram nonzero",
			op: "removeOverlaps",
			shapes: [
				{ d: "M50 0L79.4 90.5L2.4 34.5H97.6L20.6 90.5Z", fillRule: nz }
			]
		},
		{
			name: "pentagram evenodd",
			op: "removeOverlaps",
			shapes: [
				{ d: "M50 0L79.4 90.5L2.4 34.5H97.6L20.6 90.5Z", fillRule: eo }
			]
		},
		{
			name: "shared edges",
			op: "unite",
			shapes: [
				{ d: sq(0, 0, 50), fillRule: nz },
				{ d: sq(50, 0, 50), fillRule: nz },
				{ d: sq(25, 50, 50), fillRule: nz }
			]
		},
		{
			name: "tangent circles",
			op: "unite",
			shapes: [
				{ d: circle(30, 50, 25), fillRule: nz },
				{ d: circle(80, 50, 25), fillRule: nz }
			]
		},
		{
			name: "wild blob nonzero",
			op: "removeOverlaps",
			shapes: [ { d: blob(rng(3), 9, 50, 50, 50, true), fillRule: nz } ]
		},
		{
			name: "wild blob evenodd",
			op: "removeOverlaps",
			shapes: [ { d: blob(rng(3), 9, 50, 50, 50, true), fillRule: eo } ]
		},
		{
			name: "divide 3",
			op: "divide",
			shapes: [
				{ d: circle(35, 40, 30), fillRule: nz },
				{ d: circle(65, 40, 30), fillRule: nz },
				{ d: circle(50, 65, 30), fillRule: nz }
			]
		},
		{
			name: "trim 3",
			op: "trim",
			shapes: [
				{ d: circle(35, 40, 30), fillRule: nz },
				{ d: star(65, 45, 40, 15, 5), fillRule: nz },
				{ d: sq(30, 55, 40), fillRule: nz }
			]
		}
	];

	const ops: Op[] = [ "unite", "intersect", "subtract", "exclude" ];
	const n = Number(process.env.FUZZ ?? 36);

	for (let s = 1; s <= n; s++) {
		const r = rng(s * 101);

		list.push({
			name: `fuzz ${s}`,
			op: ops[ s % 4 ],
			shapes: Array.from({ length: 2 + (s % 3) }, () => randomShape(r))
		});
	}

	return list;
}

async function main(): Promise<void> {
	const sheetPath = process.argv[ 2 ];
	const all = cases();
	const rows: Buffer[] = [];
	let worst = 0;
	let sum = 0;
	let failures = 0;

	for (const c of all) {
		const ins = await Promise.all(c.shapes.map(s => mask(s.d, s.fillRule)));
		const results = compute(c);

		// Multi-shape results (divide/trim) are united for coverage, and must
		// not overlap each other.
		const resMasks = await Promise.all(results.map(r => mask(
			toPathData(r, { precision: 6 }) || "M0 0",
			"nonzero"
		)));

		const resEo = await Promise.all(results.map(r => mask(
			toPathData(r, { precision: 6 }) || "M0 0",
			"evenodd"
		)));

		const diff = new Uint8Array(CELL * CELL);
		let area = 0;

		for (let i = 0; i < diff.length; i++) {
			const want = pixel[ c.op ](ins.map(m => m[ i ] === 1));
			let cover = 0;

			for (const m of resMasks) {
				cover += m[ i ];
			}

			const eo = resEo.some(m => m[ i ] === 1);

			if (want) {
				area++;
			}

			const got = cover > 0;

			diff[ i ] = got !== want || eo !== got || cover > 1 ? 1 : 0;
		}

		let bad = 0;

		for (let y = 1; y < CELL - 1; y++) {
			for (let x = 1; x < CELL - 1; x++) {
				const i = y * CELL + x;

				if (diff[ i ]
					&& diff[ i - 1 ]
					&& diff[ i + 1 ]
					&& diff[ i - CELL ]
					&& diff[ i + CELL ]) {
					bad++;
				}
			}
		}

		const frac = area > 0 ? bad / area : bad;

		worst = Math.max(worst, frac);
		sum += frac;

		if (bad > 0) {
			failures++;
		}

		console.log(`${c.name.padEnd(22)} ${c.op.padEnd(15)} contours=${String(results.reduce((n, r) => n + r.length, 0)).padStart(3)} bad=${bad} (${(frac * 100).toFixed(4)}%)`);

		if (sheetPath) {
			rows.push(await row(c, results, diff));
		}
	}

	console.log(`\n${all.length} cases, ${failures} with real differences; worst ${(worst * 100).toFixed(4)}%, mean ${(sum / all.length * 100).toFixed(5)}% of result area`);

	if (sheetPath) {
		const cols = 2;
		const h = Math.ceil(rows.length / cols);

		await sharp({
			create: {
				width: CELL * 3 * cols + 20,
				height: CELL * h,
				channels: 3,
				background: "#fff"
			}
		})
			.composite(rows.map((input, i) => ({
				input,
				left: Math.floor(i / h) * (CELL * 3 + 20),
				top: (i % h) * CELL
			})))
			.png().toFile(sheetPath);
		console.log(`sheet: ${sheetPath}`);
	}

	if (failures > 0) {
		process.exitCode = 1;
	}
}

const COLORS = [
	"#e4572e",
	"#17bebb",
	"#ffc914",
	"#76b041",
	"#2e282a",
	"#8e7dbe"
];

async function row(
	c: Case,
	results: CurvePath[],
	diff: Uint8Array
): Promise<Buffer> {
	const label = (t: string) => `<text x="-8" y="-2" font-size="5" font-family="sans-serif" fill="#333">${t}</text>`;
	const operands = svg(c.shapes.map((s, i) => `<path d="${s.d}" fill="${COLORS[ i % COLORS.length ]}" fill-opacity="0.45" stroke="${COLORS[ i % COLORS.length ]}" stroke-width="0.4" fill-rule="${s.fillRule}"/>`).join("") + label(`${c.name} · ${c.op}`));
	const result = svg(results.map((r, i) => `<path d="${toPathData(r)}" fill="${results.length > 1 ? COLORS[ i % COLORS.length ] : "#2b59c3"}" fill-opacity="0.8" stroke="#111" stroke-width="0.35"/>`).join("") + label("result (nonzero)"));
	const rgb = Buffer.alloc(CELL * CELL * 3, 255);

	for (let i = 0; i < diff.length; i++) {
		if (diff[ i ]) {
			rgb[ i * 3 + 1 ] = 40;
			rgb[ i * 3 + 2 ] = 40;
		}
	}

	const [ a, b ] = await Promise.all([
		sharp(Buffer.from(operands)).png().toBuffer(),
		sharp(Buffer.from(result)).png().toBuffer()
	]);

	const d = await sharp(
		rgb,
		{ raw: { width: CELL, height: CELL, channels: 3 } }
	).png().toBuffer();

	return sharp({
		create: {
			width: CELL * 3,
			height: CELL,
			channels: 3,
			background: "#fff"
		}
	})
		.composite([
			{ input: a, left: 0, top: 0 },
			{ input: b, left: CELL, top: 0 },
			{ input: d, left: CELL * 2, top: 0 }
		])
		.png().toBuffer();
}

await main();
