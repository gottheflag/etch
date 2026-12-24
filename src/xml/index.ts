/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

export { decodeXML } from "./decode.js";
export { escapeText, escapeAttribute, escapeComment } from "./escape.js";
export { sanitizeXML } from "./sanitize.js";
export { tokenizeXML } from "./tokenize.js";
export { isValidXMLChar, isXMLName } from "./names.js";
export type {
	XMLToken,
	XMLDeclarationToken,
	XMLTextToken,
	XMLOpenTagToken,
	XMLCloseTagToken,
	XMLCommentToken,
	XMLCDATAToken,
	XMLProcessingInstructionToken,
	XMLTokenizeResult,
	XMLWarning,
	XMLPosition,
	XMLSpan,
	DecodeResult
} from "./types.js";
