/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * etch: an SVG parser and geometry kernel for vector tools.
 *
 * The root entry is the high-level API. Every module's building blocks are
 * also available from its own subpath (`@gottheflag/etch/path`,
 * `@gottheflag/etch/geometry`, ...) for code that needs more control.
 *
 * @example
 * import { Geometry, Path, Pathfinder, Stroke } from "@gottheflag/etch";
 *
 * const square = Path.parse("M0 0 H100 V100 H0 Z");
 * Geometry.bounds(square);
 * Pathfinder.unite([ square, Path.parse("M50 50 H150 V150 H50 Z") ]);
 * Stroke.outline(square, { width: 10, join: "round" });
 *
 * @module
 */

export {
	SVG,
	ShapeElement,
	PathElement,
	RectElement,
	CircleElement,
	EllipseElement,
	LineElement,
	PolygonElement,
	PolylineElement
} from "./svg/index.js";
export type {
	SVGDocument,
	SVGElementNode,
	SVGNode,
	TreeOptions
} from "./svg/index.js";
export { Path } from "./path/index.js";
export type { PathStringOptions, PathNode } from "./path/index.js";
export type {
	Command,
	Contour,
	ExtractResult,
	Point,
	Segment,
	Vector,
	ViewBox,
	Warning
} from "./types.js";
export type { ExtractOptions } from "./options.js";
export type {
	Box,
	Curve,
	CurveContour,
	CurvePath,
	FillRule,
	PathInput,
	PathLocation
} from "./geometry/index.js";
export type { LineCap, LineJoin, StrokeOptions } from "./stroke/index.js";
export type {
	Operand,
	OperandInput,
	PathfinderOptions
} from "./pathfinder/index.js";
export type { Matrix } from "./transform/index.js";
export type { Attribute, Attributes } from "./xml/attribute/index.js";
export * as Stroke from "./stroke/api/index.js";
export * as Geometry from "./geometry/api.js";
export * as Pathfinder from "./pathfinder/api/index.js";
export * as Transform from "./transform/api/index.js";
export * as Edit from "./edit/api/index.js";
export * as Shape from "./shape/api/index.js";
export * as Layout from "./layout/api.js";
export * as Trace from "./trace/api/index.js";
export * as Effect from "./effect/api/index.js";
