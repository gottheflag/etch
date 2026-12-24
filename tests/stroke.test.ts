/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { Segment, StrokeOptions, Vector } from "../src/index.js";
import {
	outlineElement,
	outlineStroke,
	strokeOptionsFromAttributes
} from "../src/stroke/index.js";
import {
	expandSegments,
	segmentsToContours,
	tokenizePath
} from "../src/path/index.js";
import { toSubpaths } from "../src/geometry/subpaths.js";
import { at } from "../src/math/bezier/evaluate.js";

type Poly = Vector[];

function cubicPoint(
	p0: Vector,
	p1: Vector,
	p2: Vector,
	p3: Vector,
	t: number
): Vector {
	const m = 1 - t;

	return {
		x: m * m * m * p0.x
			+ 3 * m * m * t * p1.x
			+ 3 * m * t * t * p2.x
			+ t * t * t * p3.x,
		y: m * m * m * p0.y
			+ 3 * m * m * t * p1.y
			+ 3 * m * t * t * p2.y
			+ t * t * t * p3.y
	};
}

/** Flatten an M/L/C/Z outline into closed polygons. */
function flattenOutline(segments: Segment[], steps = 64): Poly[] {
	const polys: Poly[] = [];
	let cur: Poly = [];

	let p: Vector = {
		x: 0,
		y: 0
	};

	for (const { command, values: v } of segments) {
		if (command === "M") {
			if (cur.length) {
				polys.push(cur);
			}

			p = {
				x: v[ 0 ],
				y: v[ 1 ]
			};
			cur = [ p ];
		} else if (command === "L") {
			p = {
				x: v[ 0 ],
				y: v[ 1 ]
			};
			cur.push(p);
		} else if (command === "C") {
			const p1 = {
				x: v[ 0 ],
				y: v[ 1 ]
			};

			const p2 = {
				x: v[ 2 ],
				y: v[ 3 ]
			};

			const p3 = {
				x: v[ 4 ],
				y: v[ 5 ]
			};

			for (let i = 1; i <= steps; i++) {
				cur.push(cubicPoint(p, p1, p2, p3, i / steps));
			}

			p = p3;
		} else if (command === "Z") {
			polys.push(cur);
			cur = [];
		}
	}

	if (cur.length) {
		polys.push(cur);
	}

	return polys;
}

/** Nonzero winding number of `q` with respect to closed polygons. */
function winding(polys: Poly[], q: Vector): number {
	let w = 0;

	for (const poly of polys) {
		for (let i = 0; i < poly.length; i++) {
			const a = poly[ i ];
			const b = poly[ (i + 1) % poly.length ];

			if (a.y <= q.y) {
				if (b.y > q.y
					&& (b.x - a.x) * (q.y - a.y) - (q.x - a.x) * (b.y - a.y) > 0) {
					w++;
				}
			} else if (b.y <= q.y
				&& (b.x - a.x) * (q.y - a.y) - (q.x - a.x) * (b.y - a.y) < 0) {
				w--;
			}
		}
	}

	return w;
}

/** Densely sampled source polylines (for exact distance queries). */
function sourcePolylines(d: string, steps = 400): Poly[] {
	return toSubpaths(d, 1e-6).map(sp => {
		const pts: Poly = [ sp.start ];

		for (const c of sp.segments) {
			for (let i = 1; i <= steps; i++) {
				pts.push(at(c, i / steps));
			}
		}

		return pts;
	});
}

function distToPolylines(polys: Poly[], q: Vector): number {
	let best = Infinity;

	for (const poly of polys) {
		if (poly.length === 1) {
			best = Math.min(
				best,
				Math.hypot(q.x - poly[ 0 ].x, q.y - poly[ 0 ].y)
			);
		}

		for (let i = 0; i + 1 < poly.length; i++) {
			const a = poly[ i ];
			const b = poly[ i + 1 ];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const l2 = dx * dx + dy * dy;

			const t = l2 > 0
				? Math.max(
					0,
					Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)
				)
				: 0;

			best = Math.min(
				best,
				Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy)
			);
		}
	}

	return best;
}

/**
 * With round joins and round caps the exact stroke is the set of points
 * within `width / 2` of the path. Compare that against the nonzero fill of
 * the outline on a grid, ignoring a thin band around the boundary.
 */
function assertExactRoundStroke(
	d: string,
	width: number,
	box: [ number, number, number, number ],
	grid = 120
): void {
	const options: StrokeOptions = {
		width,
		join: "round",
		cap: "round"
	};

	const outline = outlineStroke(d, options);
	const polys = flattenOutline(outline.segments);
	const src = sourcePolylines(d);
	const half = width / 2;

	const band = Math.max(
		width * 0.02,
		1e-3 * Math.max(box[ 2 ] - box[ 0 ], box[ 3 ] - box[ 1 ])
	);

	const [ x0, y0, x1, y1 ] = box;
	let checked = 0;
	const errors: string[] = [];

	for (let i = 0; i <= grid; i++) {
		for (let j = 0; j <= grid; j++) {
			const q = {
				x: x0 + (x1 - x0) * (i + 0.37) / grid,
				y: y0 + (y1 - y0) * (j + 0.61) / grid
			};

			const dist = distToPolylines(src, q);

			if (Math.abs(dist - half) < band) {
				continue;
			}

			checked++;

			const inside = winding(polys, q) !== 0;

			if (inside !== dist < half) {
				errors.push(`(${q.x.toFixed(3)}, ${q.y.toFixed(3)}) dist=${dist.toFixed(4)} inside=${inside}`);
			}
		}
	}

	assert.ok(checked > grid * grid * 0.5, "too few samples checked");
	assert.equal(
		errors.length,
		0,
		`${errors.length} mismatches, e.g. ${errors.slice(0, 5).join("; ")}`
	);
}

/**
 * Every contour must have the same orientation sign (no cancelling under
 * nonzero).
 */
function windingSigns(d: string, options: StrokeOptions): Set<number> {
	const polys = flattenOutline(outlineStroke(d, options).segments);
	const signs = new Set<number>();

	for (const poly of polys) {
		let a = 0;

		for (let i = 0; i < poly.length; i++) {
			const p = poly[ i ];
			const q = poly[ (i + 1) % poly.length ];

			a += p.x * q.y - q.x * p.y;
		}

		if (Math.abs(a) > 1e-9) {
			signs.add(Math.sign(a));
		}
	}

	return signs;
}

const EXACT: [ string, string, number, [ number, number, number, number ] ][] = [
	[ "polyline with sharp turns", "M10 80 L25 20 L40 80 L55 20 L70 80 L85 20", 7, [ 0, 10, 95, 90 ] ],
	[ "s-curve", "M10 50 C 30 -10, 70 110, 90 50", 10, [ 0, 0, 100, 100 ] ],
	[ "cubic with exact cusp", "M20 80 C 80 20, 20 20, 80 80", 6, [ 10, 25, 90, 90 ] ],
	[ "cubic with loop", "M10 80 C 110 0, -10 0, 90 80", 9, [ 0, 10, 100, 90 ] ],
	[ "tight curve, width > radius", "M20 70 C 20 30, 40 30, 40 70", 24, [ 0, 20, 60, 85 ] ],
	[ "circle with radius < half width", "M55 50 A5 5 0 1 1 45 50 A5 5 0 1 1 55 50 Z", 40, [ 20, 20, 80, 80 ] ],
	[ "thick ellipse", "M85 50 A35 6 0 1 1 15 50 A35 6 0 1 1 85 50 Z", 16, [ 0, 30, 100, 70 ] ],
	[ "u-turn", "M20 30 L80 30 L20 32", 8, [ 10, 20, 90, 40 ] ],
	[ "collinear backtracking cubic", "M10 50 C 90 50, 30 50, 60 50", 8, [ 0, 40, 100, 60 ] ],
	[ "very thick", "M30 30 C 70 30, 30 70, 70 70", 46, [ 0, 0, 100, 100 ] ],
	[ "self-crossing open path", "M50 5 C 120 50, -20 50, 50 95", 7, [ 10, 0, 90, 100 ] ]
];

for (const [ name, d, width, box ] of EXACT) {
	test(
		`outlineStroke (round/round) equals the exact stroke region: ${name}`,
		() => assertExactRoundStroke(d, width, box)
	);
}

test(
	"outlineStroke (round/round) equals the exact stroke region: seeded random paths",
	() => {
		let seed = 20261116;
		const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		const P = () => `${(rnd() * 100).toFixed(2)} ${(rnd() * 100).toFixed(2)}`;

		for (let k = 0; k < 30; k++) {
			let d = `M${P()}`;

			for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) {
				const r = rnd();

				if (r < 0.2) {
					d += ` L${P()}`;
				} else if (r < 0.35) {
					d += ` Q${P()} ${P()}`;
				} else if (r < 0.5) {
					d += ` A${(5 + rnd() * 40).toFixed(1)} ${(5 + rnd() * 40).toFixed(1)} ${(rnd() * 90).toFixed(0)} ${rnd() < 0.5 ? 1 : 0} ${rnd() < 0.5 ? 1 : 0} ${P()}`;
				} else {
					d += ` C${P()} ${P()} ${P()}`;
				}
			}

			if (rnd() < 0.3) {
				d += " Z";
			}

			const width = 0.5 + rnd() * 40;

			assert.doesNotThrow(
				() => assertExactRoundStroke(
					d,
					width,
					[ -30, -30, 130, 130 ],
					50
				),
				`path ${d} width ${width}`
			);
		}
	}
);

test(
	"outlineStroke: output uses only absolute M/L/C/Z and closed contours",
	() => {
		const r = outlineStroke(
			"M10 10 q 40 -30 80 0 t 0 50",
			{ width: 4, join: "miter", cap: "square" }
		);

		assert.ok(r.d.length > 0);
		assert.match(r.d, /^(?:[MLCZ][-\d. e]*)+$/);
		assert.ok(r.contours.every(c => c.closed === true
			&& c.points[ 0 ].onCurve));
		assert.ok(r.segments.every(s => [ "M", "L", "C", "Z" ].includes(s.command)));
	}
);

test("outlineStroke: all contours share one orientation (nonzero-safe)", () => {
	assert.equal(
		windingSigns(
			"M15 80 C 85 10, 15 10, 85 80",
			{ width: 8, join: "round", cap: "round" }
		).size,
		1
	);
	assert.equal(
		windingSigns("M20 70 C 20 30, 40 30, 40 70", { width: 24 }).size,
		1
	);
	assert.equal(
		windingSigns("M10 50 L90 50", { width: 6, dashArray: [ 10, 6 ] }).size,
		1
	);
});

test("outlineStroke: closed rectangle with miter joins is exact", () => {
	const r = outlineStroke(
		"M20 20 H80 V80 H20 Z",
		{ width: 10, join: "miter" }
	);

	const polys = flattenOutline(r.segments);

	assert.equal(polys.length, 2);

	const inside = (x: number, y: number) => winding(polys, { x, y }) !== 0;

	assert.ok(inside(15.5, 15.5));   // miter corner
	assert.ok(!inside(14.5, 50));    // outside
	assert.ok(!inside(50, 50));      // hole
	assert.ok(inside(24.5, 50));     // body
	assert.ok(!inside(25.5, 50));    // just inside the hole
});

test("outlineStroke: miter limit falls back to bevel", () => {
	const d = "M10 90 L50 10 L58 90";

	const tip = {
		x: 51.5,
		y: 1
	};

	const high = flattenOutline(outlineStroke(
		d,
		{ width: 6, join: "miter", miterLimit: 3.7 }
	).segments);

	// Interior angle ≈ 32.3° → miter ratio 1 / sin(16.15°) ≈ 3.59.
	const low = flattenOutline(outlineStroke(
		d,
		{ width: 6, join: "miter", miterLimit: 3.5 }
	).segments);

	assert.ok(winding(high, tip) !== 0);
	assert.ok(winding(low, tip) === 0);
});

test("outlineStroke: caps (butt / square / round) extend correctly", () => {
	const d = "M20 50 L80 50";

	const ext = (cap: "butt" | "square" | "round", x: number, y: number) =>
		winding(
			flattenOutline(outlineStroke(d, { width: 10, cap }).segments),
			{ x, y }
		) !== 0;

	assert.equal(ext("butt", 17, 50), false);
	assert.equal(ext("square", 17, 54), true);
	assert.equal(ext("round", 17, 50), true);
	assert.equal(ext("round", 16, 54), false);
});

test(
	"outlineStroke: zero-length subpaths draw dots for round/square caps only",
	() => {
		assert.equal(
			outlineStroke(
				"M50 50 Z",
				{ width: 10, cap: "butt" }
			).contours.length,
			0
		);
		assert.equal(
			outlineStroke(
				"M50 50 Z",
				{ width: 10, cap: "round" }
			).contours.length,
			1
		);
		assert.equal(
			outlineStroke(
				"M50 50 L50 50",
				{ width: 10, cap: "square" }
			).contours.length,
			1
		);
	}
);

test("outlineStroke: dashes, including a zero-length dash at the start (regression)", () => {
	const dots = outlineStroke(
		"M0 0 L100 0",
		{ width: 4, cap: "round", dashArray: [ 0, 10 ] }
	);

	assert.equal(dots.contours.length, 11);

	const dashes = outlineStroke(
		"M0 0 L100 0",
		{ width: 4, dashArray: [ 10, 10 ] }
	);

	assert.equal(dashes.contours.length, 5);

	const offset = outlineStroke(
		"M0 0 L100 0",
		{ width: 4, dashArray: [ 10, 10 ], dashOffset: 5 }
	);

	assert.equal(offset.contours.length, 6);
	// Invalid patterns mean a solid stroke.
	assert.equal(
		outlineStroke(
			"M0 0 L100 0",
			{ width: 4, dashArray: [ -1, 2 ] }
		).contours.length,
		1
	);
});

test("outlineStroke: tolerance controls the deviation from the exact offset", () => {
	const d = "M10 50 C 30 -10, 70 110, 90 50";
	const coarse = outlineStroke(d, { width: 10, tolerance: 0.5 });
	const fine = outlineStroke(d, { width: 10, tolerance: 0.001 });

	assert.ok(fine.segments.length > coarse.segments.length);

	// Every on-curve point of the fine outline lies within tolerance of the
	// exact boundary
	// (distance to the source = half width, or on a butt cap).
	const src = sourcePolylines(d, 4000);

	for (const c of fine.contours) {
		for (const p of c.points.filter(p => p.onCurve)) {
			const dist = distToPolylines(src, p);

			const onCap = Math.abs(p.x - 10) < 5.01
				|| Math.abs(p.x - 90) < 5.01;

			if (!onCap) {
				assert.ok(
					Math.abs(dist - 5) < 0.01,
					`point (${p.x}, ${p.y}) is ${dist} from the path`
				);
			}
		}
	}
});

test("outlineStroke: accepts segments and contours", () => {
	const d = "M10 10 L50 10 L50 50 Z";
	const segs = expandSegments(tokenizePath(d));
	const contours = segmentsToContours(segs);
	const a = outlineStroke(d, { width: 4 }).d;

	assert.equal(outlineStroke(segs, { width: 4 }).d, a);
	assert.equal(outlineStroke(contours, { width: 4 }).d, a);
	// Hand-made contours without `closed` are stroked as open.
	assert.equal(
		outlineStroke(
			[ { points: contours[ 0 ].points } ],
			{ width: 4 }
		).contours.length,
		1
	);
});

test("outlineStroke: non-positive width yields an empty outline", () => {
	assert.equal(outlineStroke("M0 0 L10 0", { width: 0 }).d, "");
	assert.equal(outlineStroke("M0 0 L10 0", { width: -2 }).d, "");
});

test("strokeOptionsFromAttributes: attributes and inline style", () => {
	assert.equal(strokeOptionsFromAttributes({ fill: "red" }), null);
	assert.equal(
		strokeOptionsFromAttributes({ stroke: "none", "stroke-width": "3" }),
		null
	);
	assert.deepEqual(
		strokeOptionsFromAttributes({
			stroke: "#000",
			"stroke-width": "2px",
			"stroke-linecap": "round",
			style: "stroke-linejoin: bevel; stroke-dasharray: 4, 2"
		}),
		{ width: 2, cap: "round", join: "bevel", dashArray: [ 4, 2 ] }
	);
	assert.deepEqual(
		strokeOptionsFromAttributes([
			{ name: "stroke", value: "currentColor", offset: 0 },
			{ name: "stroke-miterlimit", value: "10", offset: 0 }
		]),
		{ width: 1, miterLimit: 10 }
	);
});

test("outlineElement: shapes and paths", () => {
	const ring = outlineElement(
		"circle",
		{ cx: "12", cy: "12", r: "9", stroke: "#000", "stroke-width": "2" }
	);

	assert.ok(ring);

	const polys = flattenOutline(ring!.segments);

	assert.ok(winding(polys, { x: 12, y: 3 }) !== 0);
	assert.ok(winding(polys, { x: 12, y: 12 }) === 0);
	assert.equal(
		outlineElement("rect", { x: "0", y: "0", width: "5", height: "5" }),
		null
	);
	assert.ok(outlineElement(
		"path",
		{ d: "M0 0 L10 0", stroke: "black" },
		{ tolerance: 0.001 }
	)?.d);
});
