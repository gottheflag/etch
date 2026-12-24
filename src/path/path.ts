/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Contour, Segment, Warning } from "../types.js";
import type { CurvePath, PathInput } from "../geometry/types.js";
import { toContours } from "../geometry/convert/contours.js";
import { toSegments } from "../geometry/convert/segments.js";
import { clonePath } from "../geometry/convert/clone.js";
import { toCurvePath } from "../geometry/convert/to-curve-path.js";
import { segmentsToContours } from "./interpret.js";
import { segmentsToAST } from "./ast.js";
import type { PathNode, Source } from "./types.js";
import { PATH, isPath } from "./brand.js";
import type { PathCache } from "./types.js";
import { expandSegments } from "./expand.js";
import { serializePath } from "./serialize.js";
import { tokenizePath } from "./tokenize.js";
import type { PathStringOptions } from "./options.js";

/**
 * SVG path data, with every representation one property away.
 *
 * A `Path` is immutable. Each representation (segments, contours, curves) is
 * computed the first time it is asked for and then reused, so passing the same
 * `Path` to several operations parses it only once. Every etch operation that
 * takes path input accepts a `Path`.
 *
 * @example
 * const path = Path.parse("M0 0 C20 0 20 20 40 20");
 *
 * path.segments;   // SVG segments: [{ command: "M", values: [0, 0] }, {
 * command: "C", ... }]
 * path.contours;   // on/off-curve points
 * path.toCurves(); // cubic curves (CurvePath)
 * path.toAST();    // typed command nodes
 * `${path}`;       // "M0 0C20 0 20 20 40 20"
 */
export class Path {
	readonly #source: Source;
	readonly #warnings: Warning[] = [];

	#segments?: readonly Segment[];
	#contours?: readonly Contour[];
	#curves?: CurvePath;
	#string?: string;

	private constructor(source: Source) {
		this.#source = source;
	}

	/**
	 * Parses SVG path data (the `d` attribute).
	 *
	 * @remarks
	 * Parsing problems never throw; they are collected in {@link
	 * Path.warnings}.
	 */
	static parse(d: string): Path {
		return new Path({ kind: "string", d });
	}

	/**
	 * Creates a path from any path input: path data, segments, contours,
	 * curves,
	 * or another `Path` (returned as is, since paths are immutable).
	 *
	 * @remarks
	 * Arrays are copied, so later changes to them don't affect the path.
	 */
	static from(input: PathInput): Path {
		if (input instanceof Path) {
			return input;
		}

		if (isPath(input)) {
			return Path.fromCurves(input[ PATH ].curves());
		}

		if (typeof input === "string") {
			return Path.parse(input);
		}

		if (input.length === 0) {
			return new Path({ kind: "segments", segments: [] });
		}

		const first = input[ 0 ] as object;

		if ("curves" in first) {
			return Path.fromCurves(clonePath(input as CurvePath));
		}

		if ("points" in first) {
			return new Path({
				kind: "contours",
				contours: (input as readonly Contour[]).map(c => ({
					points: c.points.map(p => ({ ...p })),
					...(c.closed === undefined ? {} : { closed: c.closed })
				}))
			});
		}

		return new Path({
			kind: "segments",
			segments: (input as readonly Segment[]).map(s => ({
				command: s.command,
				values: [ ...s.values ]
			}))
		});
	}

	/**
	 * @internal Wraps curves without copying. The caller hands over ownership.
	 */
	static fromCurves(curves: CurvePath): Path {
		return new Path({ kind: "curves", curves });
	}

	/**
	 * @internal Wraps segments without copying. The caller hands over
	 *   ownership.
	 */
	static fromSegments(segments: readonly Segment[]): Path {
		return new Path({ kind: "segments", segments });
	}

	/**
	 * SVG segments: one entry per command, as written (absolute or relative),
	 * with implicit repeats expanded (`M0 0 10 10` becomes `M0 0` + `L10 10`).
	 *
	 * @remarks
	 * Paths built from contours or curves report absolute `M`, `L`, `C` and `Z`
	 * segments. The array is shared: don't mutate it.
	 */
	get segments(): readonly Segment[] {
		if (this.#segments) {
			return this.#segments;
		}

		const source = this.#source;

		switch (source.kind) {
			case "string":
				this.#segments = expandSegments(
					tokenizePath(source.d, this.#warnings),
					this.#warnings
				);
				break;
			case "segments":
				this.#segments = source.segments;
				break;
			case "contours":
				this.#segments = toSegments(this.#curvesCache());
				break;
			case "curves":
				this.#segments = toSegments(source.curves);
				break;
		}

		return this.#segments!;
	}

	/**
	 * Contours as on-curve and off-curve (control) points, the representation
	 * fonts use. The array is shared: don't mutate it.
	 */
	get contours(): readonly Contour[] {
		if (this.#contours) {
			return this.#contours;
		}

		const source = this.#source;

		this.#contours =
			source.kind === "contours" ? source.contours
				: source.kind === "curves" ? toContours(source.curves)
					: segmentsToContours(this.segments, this.#warnings);

		return this.#contours;
	}

	/** Problems found while parsing or interpreting the path data. */
	get warnings(): readonly Warning[] {
		void this.segments;

		return this.#warnings;
	}

	/**
	 * The path as cubic curves (`CurvePath`), the representation the geometry,
	 * pathfinder, transform and edit modules work on.
	 *
	 * @returns A new copy each call, safe to modify.
	 */
	toCurves(): CurvePath {
		return clonePath(this.#curvesCache());
	}

	/**
	 * The path as typed command nodes (`move`, `line`, `cubic`, `arc`, ...).
	 */
	toAST(): PathNode[] {
		return segmentsToAST(this.segments);
	}

	/**
	 * Path data for a `d` attribute.
	 *
	 * @remarks
	 * Commands are kept as they are (absolute or relative, arcs stay arcs);
	 * paths built from curves are written with `M`, `L`, `C` and `Z`.
	 */
	toString(options: PathStringOptions = {}): string {
		if (options.precision !== undefined) {
			return serializePath(
				this.toAST(),
				{ precision: options.precision }
			);
		}

		return this.#string ??= serializePath(this.toAST());
	}

	#curvesCache(): CurvePath {
		if (this.#curves) {
			return this.#curves;
		}

		const source = this.#source;

		this.#curves =
			source.kind === "curves" ? source.curves
				: source.kind === "contours" ? toCurvePath(source.contours)
					: toCurvePath(this.segments);

		return this.#curves;
	}

	/** @internal */
	get [ PATH ](): PathCache {
		return {
			curves: () => this.#curvesCache(),
			segments: () => this.segments,
			contours: () => this.contours
		};
	}
}
