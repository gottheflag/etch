/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Visual accuracy check for `outlineStroke`.
 *
 * For every case in `cases.ts`, Chromium (Skia) renders
 *   (a) the original path stroked with the case's stroke properties, and
 *   (b) the outline produced by etch, filled with the nonzero rule,
 * at high resolution, and the two coverage masks are compared pixel by pixel.
 *
 * Requires Playwright with Chromium. Not part of `pnpm test`; run with:
 *
 *   PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs SHARP_MODULE=/path/to/sharp
 * \\
 *     tsx tests/visual/compare.ts [sheet.png]
 *
 * `sharp` is only needed when a contact-sheet path is given. Set `CASES=a,b`
 * to run a subset, or `FUZZ=200 SEED=7` to run seeded random cases instead.
 *
 * Metrics per case (pixels at the render scale):
 *   - `bad`: pixels whose coverage differs by more than 50 % — real geometry
 *            differences larger than half a pixel. Reported as a fraction of
 *            the stroke's covered area.
 *   - `aa`:  sum of all coverage differences / stroke area (includes
 *            anti-aliasing noise along the edges).
 */

import { outlineStroke } from "../../src/stroke/index.js";
import { CASES, randomCases } from "./cases.js";

const CELL = 360;      // pixels per rendered cell
const MARGIN = 0.06;   // fraction of the cell kept free around the stroke

interface Job {
	name: string;
	d: string;
	outline: string;
	width: number;
	join: string;
	cap: string;
	miterLimit: number;
	dash: number[];
	dashOffset: number;
	box: [ number, number, number, number ];
	contours: number;
	segments: number;
	rendererDiffers?: string;
}

function bounds(d: string): [ number, number, number, number ] {
	const nums = d.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;

	for (let i = 0; i + 1 < nums.length; i += 2) {
		minX = Math.min(minX, nums[ i ]);
		maxX = Math.max(maxX, nums[ i ]);
		minY = Math.min(minY, nums[ i + 1 ]);
		maxY = Math.max(maxY, nums[ i + 1 ]);
	}

	return [ minX, minY, maxX, maxY ];
}

async function main(): Promise<void> {
	const modulePath = process.env.PLAYWRIGHT_MODULE ?? "playwright";
	const { chromium } = await import(modulePath);
	const outPath = process.argv[ 2 ];

	const only = process.env.CASES?.split(",").map(s => s.trim()).filter(Boolean);
	const fuzz = Number(process.env.FUZZ ?? 0);

	const source = fuzz > 0
		? randomCases(fuzz, Number(process.env.SEED ?? 1))
		: CASES;

	const jobs: Job[] = source.filter(c => !only
		|| only.includes(c.name)).map(c => {
		const t0 = performance.now();

		const result = outlineStroke(
			c.d,
			{ ...c.options, clean: process.env.CLEAN === "1" }
		);

		const ms = performance.now() - t0;

		if (ms > 2000) {
			console.warn(`slow case ${c.name}: ${ms.toFixed(0)} ms`);
		}

		return {
			name: c.name,
			d: c.d,
			outline: result.d,
			width: c.options.width ?? 1,
			join: c.options.join ?? "miter",
			cap: c.options.cap ?? "butt",
			miterLimit: c.options.miterLimit ?? 4,
			dash: [ ...(c.options.dashArray ?? []) ],
			dashOffset: c.options.dashOffset ?? 0,
			box: bounds(result.d || c.d),
			contours: result.contours.length,
			rendererDiffers: c.rendererDiffers,
			segments: result.segments.length
		};
	});

	const browser = await chromium.launch();
	const page = await browser.newPage();

	await page.setContent("<html><body style='margin:0;background:#fff'></body></html>");
	// Plain-JS browser code (kept as a string so the TypeScript loader cannot
	// inject helpers).
	await page.addScriptTag({ content: BROWSER_SCRIPT });

	const results: {
		name: string;
		rendererDiffers?: string;
		area: number;
		bad: number;
		aa: number;
		contours: number;
		segments: number;
		png: string;
	}[] = [];

	for (const job of jobs) {
		const r = await page.evaluate((
			[ j, cell, margin ]: [ Job, number, number ]
		) =>
			(globalThis as unknown as {
				renderCase: (
					j: Job,
					c: number,
					m: number
				) => {
					area: number;
					bad: number;
					aa: number;
					png: string;
				};
			}).renderCase(j, cell, margin),
		[ job, CELL, MARGIN ] as [ Job, number, number ]);

		results.push({
			name: job.name,
			contours: job.contours,
			segments: job.segments,
			rendererDiffers: job.rendererDiffers,
			...r
		});
	}

	await browser.close();

	let worstBad = 0;
	let sumBad = 0;
	let sumAA = 0;
	let counted = 0;
	const notes: string[] = [];

	console.log(
		"case".padEnd(30),
		"bad%".padStart(8),
		"aa%".padStart(8),
		"contours".padStart(9),
		"segs".padStart(6)
	);

	for (const r of results) {
		const badPct = (r.bad / Math.max(r.area, 1)) * 100;
		const aaPct = (r.aa / Math.max(r.area, 1)) * 100;

		if (r.rendererDiffers) {
			notes.push(`${r.name}: ${r.rendererDiffers}`);
		} else {
			worstBad = Math.max(worstBad, badPct);
			sumBad += badPct;
			sumAA += aaPct;
			counted++;
		}

		console.log(
			r.name.padEnd(30),
			badPct.toFixed(3).padStart(8),
			aaPct.toFixed(2).padStart(8),
			String(r.contours).padStart(9),
			String(r.segments).padStart(6),
			r.rendererDiffers ? "  (renderer differs, not counted)" : ""
		);
	}

	console.log(`\n${counted} counted cases — bad: max ${worstBad.toFixed(3)}%, mean ${(sumBad / Math.max(counted, 1)).toFixed(4)}% | aa: mean ${(sumAA / Math.max(counted, 1)).toFixed(3)}%`);

	for (const n of notes) {
		console.log(`note — ${n}`);
	}

	if (outPath) {
		await writeSheet(
			outPath,
			results.map(r => ({
				name: r.name,
				png: r.png,
				bad: r.bad / Math.max(r.area, 1) * 100,
				aa: r.aa / Math.max(r.area, 1) * 100,
				contours: r.contours,
				segments: r.segments
			}))
		);
	}

	if (worstBad > 0.5) {
		process.exitCode = 1;
	}
}

/**
 * Stitch the per-case rows into one contact sheet (needs `sharp`; set
 * SHARP_MODULE to its path).
 */
async function writeSheet(
	outPath: string,
	rows: {
		name: string;
		png: string;
		bad: number;
		aa: number;
		contours: number;
		segments: number;
	}[]
): Promise<void> {
	const sharpPath = process.env.SHARP_MODULE ?? "sharp";
	const mod = await import(sharpPath);
	const sharp = (mod.default ?? mod) as (input?: unknown) => any;
	const W = 3 * CELL;
	const LABEL = 24;
	const H = CELL + LABEL;
	const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
	const composites = [];

	for (let i = 0; i < rows.length; i++) {
		const r = rows[ i ];
		const label = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${LABEL}"><rect width="100%" height="100%" fill="#f4f4f4"/><text x="8" y="17" font-family="monospace" font-size="14">${esc(`${r.name}   bad=${r.bad.toFixed(3)}%   aa=${r.aa.toFixed(2)}%   contours=${r.contours} segs=${r.segments}   [stroke | outline | diff]`)}</text></svg>`;

		composites.push({ input: Buffer.from(label), top: i * H, left: 0 });
		composites.push({
			input: Buffer.from(r.png.split(",")[ 1 ], "base64"),
			top: i * H + LABEL,
			left: 0
		});
	}

	await sharp({
		create: {
			width: W,
			height: rows.length * H,
			channels: 3,
			background: "#ffffff"
		}
	})
		.composite(composites).png().toFile(outPath);
	console.log(`contact sheet: ${outPath}`);
}

const BROWSER_SCRIPT = `
window.renderCase = function (job, CELL, MARGIN) {
	var x0 = job.box[0], y0 = job.box[1], x1 = job.box[2], y1 = job.box[3];
	var w = Math.max(x1 - x0, 1e-6), h = Math.max(y1 - y0, 1e-6);
	var k = (CELL * (1 - 2 * MARGIN)) / Math.max(w, h);
	var ox = (CELL - w * k) / 2 - x0 * k, oy = (CELL - h * k) / 2 - y0 * k;
	function render(mode) {
		var cv = document.createElement("canvas");
		cv.width = CELL; cv.height = CELL;
		var ctx = cv.getContext("2d", { willReadFrequently: true });
		ctx.setTransform(k, 0, 0, k, ox, oy);
		if (mode === "stroke") {
			ctx.lineWidth = job.width; ctx.lineJoin = job.join; ctx.lineCap = job.cap;
			ctx.miterLimit = job.miterLimit; ctx.setLineDash(job.dash); ctx.lineDashOffset = job.dashOffset;
			ctx.stroke(new Path2D(job.d));
		} else {
			ctx.fill(new Path2D(job.outline), "nonzero");
		}
		return ctx.getImageData(0, 0, CELL, CELL).data;
	}
	var a = render("stroke"), b = render("fill");
	var row = document.createElement("canvas");
	row.width = 3 * CELL; row.height = CELL;
	var rctx = row.getContext("2d");
	var imgA = rctx.createImageData(CELL, CELL), imgB = rctx.createImageData(CELL, CELL), diff = rctx.createImageData(CELL, CELL);
	var area = 0, bad = 0, aa = 0;
	for (var i = 3; i < a.length; i += 4) {
		var ca = a[i], cb = b[i];
		area += ca / 255;
		var delta = Math.abs(ca - cb);
		aa += delta / 255;
		var g1 = 255 - ca, g2 = 255 - cb;
		imgA.data[i - 3] = imgA.data[i - 2] = imgA.data[i - 1] = g1; imgA.data[i] = 255;
		imgB.data[i - 3] = imgB.data[i - 2] = imgB.data[i - 1] = g2; imgB.data[i] = 255;
		var both = Math.min(ca, cb);
		// missing in outline = red, extra in outline = blue, shared = light
		// grey
		diff.data[i - 3] = 255 - Math.max(0, cb - ca) - both * 0.25;
		diff.data[i - 2] = 255 - delta - both * 0.25;
		diff.data[i - 1] = 255 - Math.max(0, ca - cb) - both * 0.25;
		diff.data[i] = 255;
		if (delta > 128) {
			bad++;
			diff.data[i - 3] = ca > cb ? 230 : 0; diff.data[i - 2] = 0; diff.data[i - 1] = ca > cb ? 0 : 230;
		}
	}
	rctx.putImageData(imgA, 0, 0); rctx.putImageData(imgB, CELL, 0); rctx.putImageData(diff, 2 * CELL, 0);
	rctx.strokeStyle = "#ccc";
	for (var c = 0; c < 3; c++) rctx.strokeRect(c * CELL + 0.5, 0.5, CELL - 1, CELL - 1);
	return { area: area, bad: bad, aa: aa, png: row.toDataURL("image/png") };
};
`;

main().catch(err => {
	console.error(err);
	process.exitCode = 1;
});
