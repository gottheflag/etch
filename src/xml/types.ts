/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Attributes } from "./attribute/types.js";

/**
 * `<?xml …?>` declaration token.
 */
export interface XMLDeclarationToken {
	type: "xml";
	version?: string;
	encoding?: string;
	standalone?: string;
	span?: XMLSpan;
}

/**
 * Text token.
 */
export interface XMLTextToken {
	type: "text";
	value: string;
	span?: XMLSpan;
}

/**
 * Opening (or self-closing) tag token.
 */
export interface XMLOpenTagToken {
	type: "openTag";
	name: string;
	attributes: Attributes;
	selfClosing: boolean;
	span?: XMLSpan;
}

/**
 * Closing tag token.
 */
export interface XMLCloseTagToken {
	type: "closeTag";
	name: string;
	span?: XMLSpan;
}

/**
 * Comment token.
 */
export interface XMLCommentToken {
	type: "comment";
	value: string;
	span?: XMLSpan;
}

/**
 * CDATA section token.
 */
export interface XMLCDATAToken {
	type: "cdata";
	value: string;
	span?: XMLSpan;
}

/**
 * Processing instruction token.
 */
export interface XMLProcessingInstructionToken {
	type: "pi";
	target: string;
	value: string;
	span?: XMLSpan;
}

/**
 * Any token produced by {@link tokenizeXML}.
 */
export type XMLToken =
	| XMLDeclarationToken
	| XMLTextToken
	| XMLOpenTagToken
	| XMLCloseTagToken
	| XMLCommentToken
	| XMLCDATAToken
	| XMLProcessingInstructionToken;

/**
 * Result of {@link decodeXML}.
 */
export interface DecodeResult {
	value: string;
	diagnostics: XMLWarning[];
}

/**
 * Source range of a token.
 */
export interface XMLSpan {
	start: XMLPosition;
	end: XMLPosition;
}

/**
 * Result of {@link tokenizeXML}.
 */
export interface XMLTokenizeResult {
	tokens: XMLToken[];
	warnings: XMLWarning[];
}

/**
 * A position in the source (offset, line, column).
 */
export interface XMLPosition {
	offset: number;
	line: number;
	column: number;
}

/**
 * Fields shared by all XML warnings.
 */
export interface XMLWarningBase {
	position?: XMLPosition;
	severity?: "warning" | "error";
}

/** Warning: unclosed comment. */
export interface UnclosedCommentWarning extends XMLWarningBase {
	code: "UNCLOSED_COMMENT";
}

/** Warning: unclosed c d a t a. */
export interface UnclosedCDATAWarning extends XMLWarningBase {
	code: "UNCLOSED_CDATA";
}

/** Warning: unclosed p i. */
export interface UnclosedPIWarning extends XMLWarningBase {
	code: "UNCLOSED_PI";
}

/** Warning: unclosed tag. */
export interface UnclosedTagWarning extends XMLWarningBase {
	code: "UNCLOSED_TAG";
}

/** Warning: missing tag name. */
export interface MissingTagNameWarning extends XMLWarningBase {
	code: "MISSING_TAG_NAME";
}

/** Warning: invalid tag name. */
export interface InvalidTagNameWarning extends XMLWarningBase {
	code: "INVALID_TAG_NAME";
	name?: string;
}

/** Warning: invalid attribute name. */
export interface InvalidAttributeNameWarning extends XMLWarningBase {
	code: "INVALID_ATTRIBUTE_NAME";
	name?: string;
}

/** Warning: invalid entity. */
export interface InvalidEntityWarning extends XMLWarningBase {
	code: "INVALID_ENTITY";
	entity: string;
}

/** Warning: invalid char reference. */
export interface InvalidCharReferenceWarning extends XMLWarningBase {
	code: "INVALID_CHAR_REFERENCE";
	entity: string;
}

/** Warning: invalid comment. */
export interface InvalidCommentWarning extends XMLWarningBase {
	code: "INVALID_COMMENT";
}

/** Warning: duplicate attribute. */
export interface DuplicateAttributeWarning extends XMLWarningBase {
	code: "DUPLICATE_ATTRIBUTE";
	name: string;
}

/** Warning: invalid character. */
export interface InvalidCharacterWarning extends XMLWarningBase {
	code: "INVALID_CHARACTER";
	character: string;
}

/** Warning: stalled parser. */
export interface StalledParserWarning extends XMLWarningBase {
	code: "STALLED_PARSER";
}

/**
 * Non-fatal problems found while tokenizing or decoding XML.
 */
export type XMLWarning =
	| UnclosedCommentWarning
	| UnclosedCDATAWarning
	| UnclosedPIWarning
	| UnclosedTagWarning
	| MissingTagNameWarning
	| InvalidTagNameWarning
	| InvalidAttributeNameWarning
	| InvalidEntityWarning
	| InvalidCharReferenceWarning
	| InvalidCommentWarning
	| DuplicateAttributeWarning
	| InvalidCharacterWarning
	| StalledParserWarning;
