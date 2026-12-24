/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Attributes } from "../../xml/attribute/types.js";
import type { XMLWarning } from "../../xml/types.js";

/**
 * Any node of a parsed document.
 */
export type SVGNode =
	| SVGElementNode
	| SVGTextNode
	| SVGCommentNode;

/**
 * Root of a parsed document.
 */
export interface SVGDocument {
	type: "document";
	declaration?: XMLDeclaration;
	children: SVGNode[];
	diagnostics: Array<TreeWarning | XMLWarning>;
}

/**
 * Values of the `<?xml …?>` declaration.
 */
export interface XMLDeclaration {
	version?: string;
	encoding?: string;
	standalone?: string;
}

/**
 * An element with its attributes and children.
 */
export interface SVGElementNode {
	type: "element";
	name: string;
	attributes: Attributes;
	parent?: SVGElementNode;
	children: SVGNode[];
}

/**
 * A text node (`raw` keeps the source spelling when entities were decoded).
 */
export interface SVGTextNode {
	type: "text";
	value: string;
	raw?: string;
}

/**
 * A comment node.
 */
export interface SVGCommentNode {
	type: "comment";
	value: string;
	parent?: SVGElementNode;
}

/**
 * Structural problems recovered by {@link parseTree}.
 */
export type TreeWarning =
	| UnexpectedCloseTagWarning
	| MismatchedCloseTagWarning
	| UnclosedTagWarning
	| AutoCloseTagWarning;

/**
 * A closing tag without a matching open element.
 */
export interface UnexpectedCloseTagWarning {
	code: "UNEXPECTED_CLOSE_TAG";
	tag: string;
}

/**
 * A closing tag that does not match the open element.
 */
export interface MismatchedCloseTagWarning {
	code: "MISMATCHED_CLOSE_TAG";
	expected: string;
	got: string;
}

/**
 * An element left open at the end of the input.
 */
export interface UnclosedTagWarning {
	code: "UNCLOSED_TAG";
	tag: string;
}

/**
 * An element closed implicitly by an ancestor's closing tag.
 */
export interface AutoCloseTagWarning {
	code: "AUTO_CLOSED_TAG";
	tag: string;
}

/**
 * Predicate for {@link find}.
 */
export type FindPredicate = (node: SVGNode) => boolean;

/**
 * Predicate for {@link findAll}.
 */
export type FindAllPredicate = (node: SVGNode) => boolean;

/**
 * Visitor for {@link walk}; return a {@link WalkAction} to control traversal.
 */
export type WalkHandler = (
	node: SVGNode
) => void | WalkAction;

/**
 * `"skip"` skips the node's children, `"stop"` ends the walk.
 */
export type WalkAction = "continue"
	| "skip"
	| "stop";
