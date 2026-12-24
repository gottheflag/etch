/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Low-level SVG document tools: the tree parser and serializer, tree
 * traversal, attribute and viewBox parsers, shape-element conversion and the
 * raw drawable extractor. The high-level entry point is the {@link SVG} class.
 *
 * @module
 */

export { SVG } from "./svg.js";
export { Extractor } from "./extractor.js";
export type { Draw } from "./types.js";
export {
	parseTree,
	serializeAttributes,
	serializeElement,
	serializeNode,
	serializeText,
	serializeTree,
	walkNode,
	walk,
	find,
	findAll,
	linkParents,
	isElement,
	isText,
	isComment
} from "./tree/index.js";
export type {
	SVGNode,
	SVGDocument,
	XMLDeclaration,
	SVGElementNode,
	SVGTextNode,
	SVGCommentNode,
	TreeWarning,
	UnexpectedCloseTagWarning,
	MismatchedCloseTagWarning,
	UnclosedTagWarning,
	AutoCloseTagWarning,
	TreeOptions,
	SerializeTreeOptions,
	WalkHandler,
	WalkAction,
	FindPredicate,
	FindAllPredicate
} from "./tree/index.js";
export {
	parseViewBox,
	parseViewBoxValue,
	parseAttributes,
	parseRoot
} from "./parsers.js";
export type { Attribute, Attributes } from "./parsers.js";
export {
	convertShape,
	rect,
	circle,
	ellipse,
	line,
	polygon,
	polyline,
	ShapeElement,
	PathElement,
	RectElement,
	CircleElement,
	EllipseElement,
	LineElement,
	PolygonElement,
	PolylineElement
} from "./elements/index.js";
export type { Tags } from "./elements/index.js";
