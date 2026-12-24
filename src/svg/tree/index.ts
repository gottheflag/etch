/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

export { parseTree } from "./parse.js";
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
	WalkHandler,
	WalkAction,
	FindPredicate,
	FindAllPredicate
} from "./types.js";
export type { TreeOptions, SerializeTreeOptions } from "./options.js";
export {
	serializeAttributes,
	serializeElement,
	serializeNode,
	serializeText,
	serializeTree
} from "./serialize/index.js";
export { walkNode, walk } from "./walk.js";
export { find, findAll } from "./find.js";
export { linkParents } from "./link.js";
export { isElement, isText, isComment } from "./guards.js";
