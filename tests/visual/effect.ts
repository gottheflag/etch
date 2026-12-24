/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Gallery of every effect on a few shapes, as one HTML page to review by
 * eye after changes.
 *
 * Run: `pnpm test:visual:effect [out.html]`
 */

import { Effect, Shape, Pathfinder, Path } from "../../src/index.js";
import { writeFileSync } from "node:fs";

const ring = Pathfinder.subtract(
	Shape.circle(60, 60, 50),
	Shape.circle(60, 60, 20)
);

const star = Shape.star(60, 60, 55, 25, 5);
const blob = Path.parse("M20 70 C10 20 60 0 90 25 C120 50 110 100 70 110 C40 118 25 100 20 70 Z");
const hue = (i: number, n: number) => `hsl(${(i * 360) / Math.max(1, n)}, 65%, 55%)`;
const cells: string[] = [];
const cell = (title: string, body: string) => cells.push(`<figure><svg viewBox="-20 -20 160 160" width="200" height="200">${body}</svg><figcaption>${title}</figcaption></figure>`);
const pieces = (list: any[]) => list.map((p, i) => `<path d="${p.path}" fill="${hue(i, list.length)}" stroke="#222" stroke-width="0.3"/>`).join("");
const line = (p: any, w = 0.8, c = "#222") => `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const fill = (p: any, c = "#4a7") => `<path d="${p}" fill="${c}" fill-rule="nonzero"/>`;
const ghost = (p: any) => `<path d="${p}" fill="#ddd"/>`;

cell(
	"splitRadial 8 gap 3",
	pieces(Effect.splitRadial(ring, { count: 8, gap: 3 }))
);

cell(
	"splitRings circle",
	pieces(Effect.splitRings(blob, { count: 5, gap: 2 }))
);

cell(
	"splitRings contour",
	pieces(Effect.splitRings(
		star,
		{ mode: "contour", width: 5, gap: 1.5, join: "miter" }
	))
);

cell(
	"splitStripes -30°",
	pieces(Effect.splitStripes(ring, { count: 7, angle: -30, gap: 2 }))
);

cell(
	"shatter 24 gap 1.5",
	pieces(Effect.shatter(blob, { count: 24, gap: 1.5, seed: 4 }))
);

cell("lowPoly 40", pieces(Effect.lowPoly(star, { count: 40, seed: 2 })));

cell(
	"zigZag corner",
	ghost(star) + line(Effect.zigZag(star, { size: 3, ridges: 3 }))
);

cell(
	"zigZag smooth",
	ghost(blob) + line(Effect.zigZag(
		blob,
		{ size: 3, ridges: 8, points: "smooth" }
	))
);

cell("roughen", fill(Effect.roughen(blob, { size: 3, detail: 15 })));

cell(
	"roughen smooth",
	fill(Effect.roughen(star, { size: 4, detail: 12, points: "smooth" }))
);

cell(
	"bloat 0.6 hexagon",
	ghost(Shape.polygon(60, 60, 50, 6)) + fill(
		Effect.puckerBloat(Shape.polygon(60, 60, 50, 6), { amount: 0.6 }),
		"#a5c8"
	)
);

cell(
	"pucker -0.7 circle",
	ghost(Shape.circle(60, 60, 50)) + fill(Effect.puckerBloat(
		Shape.circle(60, 60, 50),
		{ amount: -0.7 }
	))
);

cell(
	"scallop out",
	fill(Effect.scallop(Shape.circle(60, 60, 45), { count: 14 }))
);

cell(
	"scallop in, depth .6",
	fill(Effect.scallop(star, { width: 14, direction: "in", depth: 0.6 }))
);

cell(
	"hatch 30°",
	ghost(blob) + line(Effect.hatch(blob, { spacing: 4, angle: 30 }), 0.6)
);

cell(
	"crossHatch ring",
	ghost(ring) + line(Effect.crossHatch(ring, { spacing: 5 }), 0.5)
);

cell(
	"contourFill",
	line(Effect.contourFill(star, { spacing: 4, outline: true }), 0.6)
);

cell(
	"spiralFill",
	ghost(blob) + line(Effect.spiralFill(blob, { spacing: 4 }), 0.6)
);

cell(
	"stipple + density",
	line(blob, 0.5) + fill(
		Effect.dots(
			Effect.stipple(
				blob,
				{ spacing: 2.2, density: p => 1 - p.x / 120, seed: 3 }
			),
			0.8
		),
		"#222"
	)
);

cell(
	"longShadow",
	fill(
		Effect.longShadow(star, { length: 60, angle: 45 }),
		"#0003"
	) + fill(star, "#e85")
);

const ex = Effect.extrude(
	Shape.star(50, 50, 45, 20, 5),
	{ depth: 18, angle: 50 }
)!;

cell(
	"extrude",
	ex.sides.map((s, i) => fill(
		s,
		`hsl(20,60%,${30 + (i * 25) / ex.sides.length}%)`
	)).join("") + fill(ex.front, "#e85")
);

cell(
	"multiOutline",
	multiRings(Effect.multiOutline(
		star,
		{ count: 3, width: 3, gap: 2.5 }
	)) + fill(star, "#e85")
);

function multiRings(r: any[]) {
	return r.map(x => fill(x.path, "#258")).join("");
}

cell(
	"inline",
	fill(blob, "#258") + Effect.multiOutline(
		blob,
		{ side: "inside", count: 2, width: 2, gap: 3 }
	).map(x => fill(x.path, "#fff")).join("")
);

const petal = Path.parse("M60 10 C70 25 70 40 60 50 C50 40 50 25 60 10 Z");

cell(
	"repeatRadial 10",
	Effect.repeatRadial(
		petal,
		{ count: 10, center: { x: 60, y: 60 } }
	).map((c, i) => fill(c.path, hue(i, 10))).join("")
);

cell(
	"repeatGrid brick",
	Effect.repeatGrid(
		Shape.rect({ x: 0, y: 0, width: 26, height: 12, radius: 2 }),
		{ rows: 6, columns: 4, gap: 3, shift: { x: 14 } }
	).map(c => fill(c.path, "#b65")).join("")
);

cell(
	"repeatMirror",
	Effect.repeatMirror(Path.parse("M60 10 C20 10 10 60 30 90 C40 100 55 105 60 110 Z")).map((c, i) => fill(
		c.path,
		i ? "#68c" : "#36a"
	)).join("")
);

cell(
	"scatter along",
	line("M0 100 C40 0 80 140 120 20") + Effect.scatter(
		star,
		{
			count: 9,
			along: "M0 100 C40 0 80 140 120 20",
			scale: [ 0.08, 0.2 ],
			rotation: [ 0, 72 ],
			align: true
		}
	).map(c => fill(c.path, "#e85")).join("")
);

cell(
	"scatter inside",
	line(blob, 0.5) + Effect.scatter(
		Shape.circle(0, 0, 4),
		{ count: 60, inside: blob, spacing: 9, scale: [ 0.4, 1.2 ], seed: 5 }
	).map((c, i) => fill(c.path, hue(i, 60))).join("")
);

writeFileSync(
	process.argv[ 2 ] ?? "effects.html",
	`<!doctype html><style>body{display:flex;flex-wrap:wrap;gap:6px;font:12px sans-serif;margin:8px;background:#fff}figure{margin:0;border:1px solid #ddd}figcaption{text-align:center;padding:2px}</style>${cells.join("")}`
);

console.log(`${cells.length} effects -> ${process.argv[ 2 ] ?? "effects.html"}`);
