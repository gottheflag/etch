/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "./xml/attribute/types.js";

/**
 * All SVG path commands are supported.
 *
 * UPPERCASE = absolute, lowercase = relative.
 *
 * @see {@link
 * https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/d#path_commands | MDN SVG path commands}
 * @see {@link https://svgwg.org/svg2-draft/paths.html#PathDataBNF | SVG 2 Path
 * Data}
 */
export type Command =
	| "M" | "m" | "L" | "l" | "H" | "h"
	| "V" | "v" | "C" | "c" | "S" | "s"
	| "Q" | "q" | "T" | "t" | "A"
	| "a" | "Z" | "z";

/**
 * A single fully parsed SVG path segment.
 *
 * @example
 * `<path d="M100 50 ...">`
 *
 * ```
 * {
 * 	command: "M",
 * 	values: [ 100, 50 ]
 * }
 */
export type Segment = {
	command: Command;
	values: number[];
};

/**
 * A single 2D vector.
 */
export interface Vector {
	x: number;
	y: number;
}

/**
 * Representation of a quadratic bezier segment.
 *
 * ```
 * on-curve     off-curve     on-curve
 *    p0 --------- p1 ---------- p2
 * ```
 */
export interface Quadratic {
	/** Start point (onCurve) */
	p0: Vector;
	/** Control point (offCurve) */
	p1: Vector;
	/** End point (onCurve) */
	p2: Vector;
}

/**
 * Non-fatal parsing issues as warnings.
 *
 * | Code                    | Description                           | Properties
 * |:------------------------|:--------------------------------------|:-----------
 * | `NO_PATHS`              | No paths found in SVG content.        | -
 * | `INVALID_VIEWBOX`       | Invalid viewbox attribute.            | `value` - the invalid value
 * | `NO_VIEWBOX`            | No viewbox, width or height.          | -
 * | `UNSUPPORTED_COMMAND`   | Unsupported command.                  | `value` - the unsupported command
 * | `INVALID_COMMAND`       | Not a path command.                   | `value` - the text found
 * | `UNSUPPORTED_SHAPE`     | Not a basic shape element.            | `value` - the tag name
 * | `INVALID_VALUE_COUNT`   | Invalid number of values for command. | `value` - the command, `expected` - the expected number of values
 * | `MALFORMED_PATH`        | Malformed path.                       | `tag` - the full tag (e.g. `<path d="...">`)
 * | `MALFORMED_DRAW`        | Malformed path data in a draw list.   | `index` - the draw's position
 * | `INVALID_COMMAND_VALUE` | Invalid command value.                | `command` - the command, `value` - the invalid value
 * | `INVALID_TRANSFORM`     | Malformed `transform` attribute.      | `value` - the attribute value
 */
export type Warning =
	| { code: "NO_PATHS" }
	| { code: "INVALID_VIEWBOX"; value?: string }
	| { code: "NO_VIEWBOX" }
	| { code: "UNSUPPORTED_COMMAND"; value: Command }
	| { code: "INVALID_COMMAND"; value: string }
	| { code: "UNSUPPORTED_SHAPE"; value: string }
	| { code: "INVALID_VALUE_COUNT"; value: Command; expected: number }
	| { code: "MALFORMED_PATH"; tag: string }
	| { code: "MALFORMED_DRAW"; index: number }
	| { code: "INVALID_COMMAND_VALUE"; command: Command; value: string }
	| { code: "INVALID_TRANSFORM"; value: string };

/**
 * The viewbox of the SVG content.
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/viewBox | MDN SVG viewbox}
 */
export interface ViewBox {
	/**
	 * The x coordinate of the viewbox.
	 */
	x: number;
	/**
	 * The y coordinate of the viewbox.
	 */
	y: number;
	/**
	 * The width of the viewbox.
	 */
	width: number;
	/**
	 * The height of the viewbox.
	 */
	height: number;
}

/**
 * A contour (subpath) as a sequence of on-curve and off-curve points.
 */
export interface Contour {
	/** Points in drawing order. The first point is always on-curve. */
	points: Point[];
	/**
	 * `true` when the subpath is closed (`Z`). Contours produced by
	 * {@link segmentsToContours} always set it; hand-made contours may omit it,
	 * in which case consumers treat the contour as closed for filling
	 * and as open for stroking.
	 */
	closed?: boolean;
}

/**
 * A single point in a contour.
 *
 * `onCurve=true` indicates a point on the curve (node).
 * `onCurve=false` indicates an off-curve control point.
 */
export interface Point extends Vector {
	/**
	 * True if the point lies on the curve outline.
	 */
	onCurve: boolean;
	/**
	 * Shorthand alias for `onCurve`.
	 *
	 * @remarks
	 * Always set (and equal to `onCurve`) on points produced by etch.
	 */
	on?: boolean;
}

/**
 * Geometry extracted from an SVG document by {@link SVG.extract}.
 */
export interface ExtractResult {
	/**
	 * The viewbox of the SVG content.
	 *
	 * @see {@link https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/viewBox | MDN SVG viewbox}
	 */
	viewBox: ViewBox;
	/**
	 * Convenience alias for `viewBox.width`.
	 */
	width: number;
	/**
	 * Convenience alias for `viewBox.height`.
	 */
	height: number;
	/**
	 * All expanded path segments for all drawable shapes,
	 * after tokenization + expansion.
	 *
	 * Allows high-level parsing of the SVG content.
	 */
	commands: Segment[];
	/**
	 * The contours of the SVG content.
	 */
	contours: Contour[];
	/**
	 * The occupied space of the SVG content.
	 *
	 * @remarks
	 * The distance which the content will be drawn.
	 */
	advanceWidth?: number;
	/**
	 * Non-fatal result warnings.
	 */
	warnings: Warning[];
	/**
	 * Attributes of the root `<svg>` element.
	 */
	attributes: Attributes;
}

export type { ExtractOptions } from "./options.js";
