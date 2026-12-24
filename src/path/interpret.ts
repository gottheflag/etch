/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
	Command,
	Warning,
	Segment,
	Contour,
	Point,
	Vector
} from "../types.js";
import { arcToCubics } from "./arc.js";

/**
 * Convert path segments into contours. Uppercase commands are absolute,
 * lowercase ones relative to the current point (`cx + dx`).
 *
 * Each contour is a list of points with an `onCurve` flag:
 * - `onCurve: true` — an on-curve point (segment endpoint / vertex).
 * - `onCurve: false` — a Bézier control point. One control point between two
 *   on-curve points is a quadratic, two are a cubic. Arcs are converted to
 * cubics.
 *
 * `contour.closed` is `true` when the subpath was terminated with `Z`/`z`.
 *
 * @param segments Expanded segments (one command each).
 * @param warnings Collects problems found along the way.
 *
 * @see {@link https://svgwg.org/svg2-draft/paths.html | SVG 2 Paths}
 */
export function segmentsToContours(
	segments: readonly Segment[],
	warnings: Warning[] | null = null
): Contour[] {
	const contours: Contour[] = [];

	let current: Contour | null = null;

	// The previous cubic's second control and the previous quadratic's
	// control, which `S` and `T` mirror.
	let prevC2: Vector | null = null;
	let prevQ1: Vector | null = null;
	let prevCmd: Command | null = null;

	// Current point and the current subpath's start.
	let cx = 0;
	let cy = 0;
	let sx = 0;
	let sy = 0;

	/**
	 * Start a new contour at (x, y).
	 */
	const start = (x: number, y: number) => {
		current = {
			points: [],
			closed: false
		};
		contours.push(current);
		current.points.push({ x, y, onCurve: true, on: true });
		cx = x;
		cy = y;
		sx = x;
		sy = y;
	};

	/**
	 * Push a point into the current contour.
	 *
	 * Per the SVG spec, a drawing command that follows `Z` without an
	 * explicit `M` starts a new subpath at the start point of the previous one.
	 */
	const addPoint = (p: Point) => {
		if (!current) {
			start(sx, sy);
		}

		current!.points.push({
			x: p.x,
			y: p.y,
			onCurve: p.onCurve,
			on: p.onCurve
		});
		cx = p.x;
		cy = p.y;
	};

	/**
	 * Reset control points for the next segment.
	 */
	const reset = (cmd: Command) => {
		prevCmd = cmd;
		prevC2 = null;
		prevQ1 = null;
	};

	/**
	 * First control of `S`/`s`: the previous cubic's second control mirrored
	 * through the current point, or the current point itself.
	 */
	const smoothCubicC1 = (): Vector => {
		if ((prevCmd === "C" || prevCmd === "c" || prevCmd === "S" || prevCmd === "s")
			&& prevC2) {
			return {
				x: 2 * cx - prevC2.x,
				y: 2 * cy - prevC2.y
			};
		}

		return {
			x: cx,
			y: cy
		};
	};

	/**
	 * Control of `T`/`t`: the previous quadratic's control mirrored through
	 * the current point, or the current point itself.
	 */
	const smoothQuadQ1 = (): Vector => {
		if ((prevCmd === "Q" || prevCmd === "q" || prevCmd === "T" || prevCmd === "t")
			&& prevQ1) {
			return {
				x: 2 * cx - prevQ1.x,
				y: 2 * cy - prevQ1.y
			};
		}

		return {
			x: cx,
			y: cy
		};
	};

	for (const { command, values } of segments) {
		switch (command) {
			// move to
			case "M": {
				const [ x, y ] = values;

				start(x, y);

				reset(command);
				break;
			}
			case "m": {
				const [ dx, dy ] = values;
				const xAbs = cx + dx; // relative > add delta to current
				const yAbs = cy + dy;

				start(xAbs, yAbs);
				reset(command);
				break;
			}

			// line to
			case "L": {
				const [ x, y ] = values;

				addPoint({ x, y, onCurve: true });

				reset(command);
				break;
			}
			case "l": {
				const [ dx, dy ] = values;

				addPoint({
					x: cx + dx,
					y: cy + dy,
					onCurve: true
				}); // relative add

				reset(command);
				break;
			}

			// horizontal line
			case "H": {
				const [ x ] = values;

				addPoint({ x, y: cy, onCurve: true }); // y unchanged

				reset(command);
				break;
			}
			case "h": {
				const [ dx ] = values;

				addPoint({
					x: cx + dx,
					y: cy,
					onCurve: true
				}); // move only in x

				reset(command);
				break;
			}

			// vertical line
			case "V": {
				const [ y ] = values;

				addPoint({ x: cx, y, onCurve: true }); // x unchanged

				reset(command);
				break;
			}
			case "v": {
				const [ dy ] = values;

				addPoint({
					x: cx,
					y: cy + dy,
					onCurve: true
				}); // move only in y

				reset(command);
				break;
			}

			// Cubic bezier
			case "C": {
				const [ x1, y1, x2, y2, x, y ] = values;

				addPoint({ x: x1, y: y1, onCurve: false });
				addPoint({ x: x2, y: y2, onCurve: false });
				addPoint({ x, y, onCurve: true });

				prevC2 = {
					x: x2,
					y: y2
				};
				prevQ1 = null;
				prevCmd = command;

				break;
			}
			case "c": {
				const [ dx1, dy1, dx2, dy2, dx, dy ] = values;

				const x0 = cx;
				const y0 = cy;

				const x1 = x0 + dx1;
				const y1 = y0 + dy1; // relative first control = current + delta
				const x2 = x0 + dx2;
				const y2 = y0 + dy2; // relative second control
				const x = x0 + dx;
				const y = y0 + dy; // relative end

				addPoint({ x: x1, y: y1, onCurve: false });
				addPoint({ x: x2, y: y2, onCurve: false });
				addPoint({ x, y, onCurve: true });

				prevC2 = {
					x: x2,
					y: y2
				};
				prevQ1 = null;
				prevCmd = command;

				break;
			}

			// Smooth cubic
			case "S": {
				const [ x2, y2, x, y ] = values;
				const c1 = smoothCubicC1();

				addPoint({ x: c1.x, y: c1.y, onCurve: false });
				addPoint({ x: x2, y: y2, onCurve: false });
				addPoint({ x, y, onCurve: true });

				prevC2 = {
					x: x2,
					y: y2
				};
				prevQ1 = null;
				prevCmd = command;

				break;
			}
			case "s": {
				const [ dx2, dy2, dx, dy ] = values;
				// relative second control
				const x2 = cx + dx2;
				const y2 = cy + dy2;
				// relative end
				const xAbs = cx + dx;
				const yAbs = cy + dy;

				const c1 = smoothCubicC1();

				addPoint({ x: c1.x, y: c1.y, onCurve: false });
				addPoint({ x: x2, y: y2, onCurve: false });
				addPoint({ x: xAbs, y: yAbs, onCurve: true });

				prevC2 = {
					x: x2,
					y: y2
				};
				prevQ1 = null;
				prevCmd = command;

				break;
			}

			// quadratic bezier
			case "Q": {
				const [ x1, y1, x, y ] = values;

				addPoint({ x: x1, y: y1, onCurve: false });
				addPoint({ x, y, onCurve: true });

				prevQ1 = {
					x: x1,
					y: y1
				};
				prevC2 = null;
				prevCmd = command;

				break;
			}
			case "q": {
				const [ dx1, dy1, dx, dy ] = values;

				const x0 = cx;
				const y0 = cy;

				const x1 = x0 + dx1;
				const y1 = y0 + dy1; // relative control
				const x = x0 + dx;
				const y = y0 + dy; // relative end

				addPoint({ x: x1, y: y1, onCurve: false });
				addPoint({ x, y, onCurve: true });

				prevQ1 = {
					x: x1,
					y: y1
				};
				prevC2 = null;
				prevCmd = command;

				break;
			}

			// Smooth quadratic
			case "T": {
				const [ x, y ] = values;
				const q1 = smoothQuadQ1();

				addPoint({ x: q1.x, y: q1.y, onCurve: false });
				addPoint({ x, y, onCurve: true });

				prevQ1 = q1;
				prevC2 = null;
				prevCmd = command;

				break;
			}
			case "t": {
				const [ dx, dy ] = values;
				const xAbs = cx + dx; // relative endpoint
				const yAbs = cy + dy;

				const q1 = smoothQuadQ1();

				addPoint({ x: q1.x, y: q1.y, onCurve: false });
				addPoint({ x: xAbs, y: yAbs, onCurve: true });

				prevQ1 = q1;
				prevC2 = null;
				prevCmd = command;

				break;
			}

			// Arc
			case "A": {
				const [ rx, ry, rot, large, sweep, x, y ] = values;

				const cubics = arcToCubics(
					cx,
					cy,
					rx,
					ry,
					rot,
					large,
					sweep,
					x,
					y
				);

				for (const cubic of cubics) {
					addPoint({ x: cubic.x1, y: cubic.y1, onCurve: false });
					addPoint({ x: cubic.x2, y: cubic.y2, onCurve: false });
					addPoint({ x: cubic.x, y: cubic.y, onCurve: true });
				}

				reset(command);
				break;
			}
			case "a": {
				const [ rx, ry, rot, large, sweep, dx, dy ] = values;
				const x = cx + dx;
				const y = cy + dy;

				const cubics = arcToCubics(
					cx,
					cy,
					rx,
					ry,
					rot,
					large,
					sweep,
					x,
					y
				);

				for (const cubic of cubics) {
					addPoint({ x: cubic.x1, y: cubic.y1, onCurve: false });
					addPoint({ x: cubic.x2, y: cubic.y2, onCurve: false });
					addPoint({ x: cubic.x, y: cubic.y, onCurve: true });
				}

				reset(command);
				break;
			}

			// Close path
			case "Z":
			case "z": {
				const open = current as Contour | null;

				if (open) {
					open.closed = true;
					cx = sx;
					cy = sy;
				}

				current = null;

				reset(command);
				break;
			}

			default: {
				warnings?.push({
					code: "INVALID_COMMAND",
					value: command as Command
				});

				reset(command);
				break;
			}
		}
	}

	return contours;
}
