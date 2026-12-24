/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

export function escapeText(
	value: string
): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

/**
 * Escape a value for a double-quoted attribute.
 */
export function escapeAttribute(
	value: string
): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;");
}

/**
 * Make text safe inside `<!-- … -->`: XML forbids `--` in a comment and a
 * comment ending in `-`, so a space goes after every hyphen that another
 * hyphen follows (`a -- b` → `a - - b`, `---` → `- - -`) and after a final one.
 */
export function escapeComment(
	value: string
): string {
	return value
		.replace(/-(?=-)/g, "- ")
		.replace(/-$/, "- ");
}
