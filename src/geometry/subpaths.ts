/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Contour, Point, Segment, Vector } from "../types.js";
import type { CurvePath, PathInput, Subpath } from "./types.js";
import { PATH, isPath } from "../path/brand.js";
import { tokenizePath } from "../path/tokenize.js";
import { expandSegments } from "../path/expand.js";
import { arcToCubics } from "../path/arc.js";
import { lineCubic, quadCubic } from "../math/bezier/make.js";
import type { Cubic } from "../math/bezier/types.js";

/**
 * Largest angle per cubic so that an arc of radius `r` stays within
 * `tolerance`.
 */
function arcStep(rx: number, ry: number, tolerance: number): number {
	const r = Math.max(Math.abs(rx), Math.abs(ry));

	if (!(r > 0) || !(tolerance > 0)) {
		return Math.PI / 2;
	}

	const ratio = tolerance / (2.73e-4 * r);

	return Math.min(
		Math.PI / 2,
		Math.max(Math.PI / 64, (Math.PI / 2) * Math.pow(ratio, 1 / 6))
	);
}

function isContourArray(
	input: readonly Segment[] | readonly Contour[]
): input is readonly Contour[] {
	return input.length > 0 && "points" in (input[ 0 ] as object);
}

/**
 * Normalize any supported input into absolute subpaths.
 *
 * @internal
 */
export function toSubpaths(input: PathInput, tolerance: number): Subpath[] {
	if (isPath(input)) {
		return segmentsToSubpaths(
			input[ PATH ].segments() as Segment[],
			tolerance
		);
	}

	if (typeof input === "string") {
		return segmentsToSubpaths(
			expandSegments(tokenizePath(input)),
			tolerance
		);
	}

	if (input.length === 0) {
		return [];
	}

	if ("curves" in (input[ 0 ] as object)) {
		return curvePathToSubpaths(input as CurvePath);
	}

	return isContourArray(input as readonly Segment[] | readonly Contour[])
		? (input as readonly Contour[]).map(contourToSubpath).filter((s): s is Subpath => s !== null)
		: segmentsToSubpaths(expandSegments(input as Segment[]), tolerance);
}

/** Curves are already cubic: copy them into subpaths as they are. */
function curvePathToSubpaths(path: CurvePath): Subpath[] {
	return path.map(c => {
		const segments: Cubic[] = c.curves.map(s => {
			const cubic: Cubic = {
				p0: { x: s.p0.x, y: s.p0.y },
				p1: { x: s.p1.x, y: s.p1.y },
				p2: { x: s.p2.x, y: s.p2.y },
				p3: { x: s.p3.x, y: s.p3.y }
			};

			if (s.line) {
				cubic.line = true;
			}

			return cubic;
		});

		return {
			segments,
			closed: c.closed,
			start: { x: c.start.x, y: c.start.y },
			drawn: segments.length > 0
		};
	});
}

function segmentsToSubpaths(segments: Segment[], tolerance: number): Subpath[] {
	const out: Subpath[] = [];
	let current: Subpath | null = null;
	let cx = 0;
	let cy = 0;
	let sx = 0;
	let sy = 0;
	let prevC2: Vector | null = null; // last cubic control (for S/s)
	let prevQ1: Vector | null = null; // last quadratic control (for T/t)

	const begin = (x: number, y: number) => {
		current = {
			segments: [],
			closed: false,
			start: { x, y },
			drawn: false
		};
		out.push(current);
		cx = sx = x;
		cy = sy = y;
	};

	const push = (c: Cubic) => {
		if (!current) {
			begin(sx, sy);
		}

		current!.segments.push(c);
		current!.drawn = true;
		cx = c.p3.x;
		cy = c.p3.y;
	};

	for (const { command, values: v } of segments) {
		const rel = command === command.toLowerCase();
		const ox = rel ? cx : 0;
		const oy = rel ? cy : 0;
		let c2: Vector | null = null;
		let q1: Vector | null = null;

		switch (command.toUpperCase()) {
			case "M":
				begin(ox + v[ 0 ], oy + v[ 1 ]);
				break;
			case "L":
				push(lineCubic(
					{ x: cx, y: cy },
					{ x: ox + v[ 0 ], y: oy + v[ 1 ] }
				));
				break;
			case "H":
				push(lineCubic({ x: cx, y: cy }, { x: ox + v[ 0 ], y: cy }));
				break;
			case "V":
				push(lineCubic({ x: cx, y: cy }, { x: cx, y: oy + v[ 0 ] }));
				break;
			case "C": {
				c2 = {
					x: ox + v[ 2 ],
					y: oy + v[ 3 ]
				};
				push({
					p0: { x: cx, y: cy },
					p1: { x: ox + v[ 0 ], y: oy + v[ 1 ] },
					p2: c2,
					p3: { x: ox + v[ 4 ], y: oy + v[ 5 ] }
				});
				break;
			}
			case "S": {
				const p1 = prevC2
					? { x: 2 * cx - prevC2.x, y: 2 * cy - prevC2.y }
					: { x: cx, y: cy };

				c2 = {
					x: ox + v[ 0 ],
					y: oy + v[ 1 ]
				};
				push({
					p0: { x: cx, y: cy },
					p1,
					p2: c2,
					p3: { x: ox + v[ 2 ], y: oy + v[ 3 ] }
				});
				break;
			}
			case "Q": {
				q1 = {
					x: ox + v[ 0 ],
					y: oy + v[ 1 ]
				};
				push(quadCubic(
					{ x: cx, y: cy },
					q1,
					{ x: ox + v[ 2 ], y: oy + v[ 3 ] }
				));
				break;
			}
			case "T": {
				q1 = prevQ1
					? { x: 2 * cx - prevQ1.x, y: 2 * cy - prevQ1.y }
					: { x: cx, y: cy };
				push(quadCubic(
					{ x: cx, y: cy },
					q1,
					{ x: ox + v[ 0 ], y: oy + v[ 1 ] }
				));
				break;
			}
			case "A": {
				const x = ox + v[ 5 ];
				const y = oy + v[ 6 ];
				const step = arcStep(v[ 0 ], v[ 1 ], tolerance);

				const cubics = arcToCubics(
					cx,
					cy,
					v[ 0 ],
					v[ 1 ],
					v[ 2 ],
					v[ 3 ],
					v[ 4 ],
					x,
					y,
					step
				);

				if (cubics.length === 0) {
					push(lineCubic({ x: cx, y: cy }, { x, y }));
				}

				for (const k of cubics) {
					const p0 = {
						x: cx,
						y: cy
					};

					const end = {
						x: k.x,
						y: k.y
					};

					const degenerate = Math.abs(v[ 0 ]) < 1e-12
						|| Math.abs(v[ 1 ]) < 1e-12;

					push(degenerate
						? lineCubic(p0, end)
						: {
							p0,
							p1: { x: k.x1, y: k.y1 },
							p2: { x: k.x2, y: k.y2 },
							p3: end,
							...(k.arc ? { arc: k.arc } : {})
						});
				}

				break;
			}
			case "Z": {
				if (current) {
					const cur: Subpath = current;

					cur.closed = true;
					cur.drawn = true;

					if (cx !== sx || cy !== sy) {
						cur.segments.push(lineCubic(
							{ x: cx, y: cy },
							{ x: sx, y: sy }
						));
					}
				}

				current = null;
				cx = sx;
				cy = sy;
				break;
			}
		}

		prevC2 = c2;
		prevQ1 = q1;
	}

	return out;
}

/**
 * Convert a contour (on/off-curve points) into a subpath.
 * One off-curve point between on-curve points is a quadratic, two are a
 * cubic, and longer runs are TrueType-style quadratic splines (implied
 * on-curve midpoints).
 */
function contourToSubpath(contour: Contour): Subpath | null {
	const pts = contour.points;

	if (pts.length === 0) {
		return null;
	}

	const closed = contour.closed === true;

	// Rotate so the contour starts on an on-curve point.
	let first = pts.findIndex(p => p.onCurve);
	let ring: Point[];

	if (first === -1) {
		// All off-curve (closed quadratic spline): start at an implied
		// midpoint.
		const a = pts[ 0 ];
		const b = pts[ 1 % pts.length ];

		ring = [
			{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, onCurve: true },
			...pts.slice(1),
			pts[ 0 ]
		];
		first = 0;
	} else {
		ring = closed
			? [ ...pts.slice(first), ...pts.slice(0, first) ]
			: pts.slice(first);
	}

	const start = {
		x: ring[ 0 ].x,
		y: ring[ 0 ].y
	};

	const sub: Subpath = {
		segments: [],
		closed,
		start,
		drawn: ring.length > 1 || closed
	};

	const seq = closed ? [ ...ring, ring[ 0 ] ] : ring;

	let anchor: Vector = start;
	let offs: Vector[] = [];

	for (let i = 1; i < seq.length; i++) {
		const p = seq[ i ];

		if (!p.onCurve) {
			offs.push({ x: p.x, y: p.y });
			continue;
		}

		const end = {
			x: p.x,
			y: p.y
		};

		if (offs.length === 0) {
			sub.segments.push(lineCubic(anchor, end));
		} else if (offs.length === 2) {
			sub.segments.push({
				p0: anchor,
				p1: offs[ 0 ],
				p2: offs[ 1 ],
				p3: end
			});
		} else {
			// Quadratic spline: implied on-curve points between consecutive
			// controls.
			let a = anchor;

			for (let k = 0; k < offs.length; k++) {
				const b = k === offs.length - 1
					? end
					: {
						x: (offs[ k ].x + offs[ k + 1 ].x) / 2,
						y: (offs[ k ].y + offs[ k + 1 ].y) / 2
					};

				sub.segments.push(quadCubic(a, offs[ k ], b));
				a = b;
			}
		}

		anchor = end;
		offs = [];
	}

	return sub;
}
