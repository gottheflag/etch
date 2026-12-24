/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

const XML_NAME_RE =
	/^[A-Za-z_][A-Za-z0-9._:-]*$/;

/**
 * Whether `name` is a valid XML name.
 */
export function isXMLName(
	value: string
): boolean {
	return XML_NAME_RE.test(value);
}

/**
 * Whether an element's content is raw text (`script`, `style`). @internal
 */
export function isRawTextElement(name: string) {
	const lower = name.toLowerCase();

	return (
		lower === "style"
		|| lower === "script"
	);
}

/**
 * @see {@link https://www.w3.org/TR/xml/#charsets | XML 1.0}
 * @see {@link https://www.unicode.org/glossary/#BMP | BMP} (Basic Multilingual
 * Plane)
 * @see {@link https://www.unicode.org/charts | Unicode Character Charts}
 * @see {@link https://www.unicode.org/faq/utf_bom.html#utf16-2 | UTF-16 BOM}
 *
 * @returns `true` if the character is valid.
 */
export function isValidXMLChar(char: string): boolean {
	const code = char.codePointAt(0);

	/**
	 * Using `==` here is intentional.
	 *
	 * The `null` value is a valid character.
	 * and `==` matches both `null` and `undefined`.
	 * while rejecting all numbers.
	 *
	 * @remarks Equivalent to `code === undefined || code === null`
	*/
	if (code == null) {
		return false;
	}

	return (
		/* tab */
		code === 0x9 ||

		/* line feed */
		code === 0xA ||

		/* carriage return */
		code === 0xD ||

		/* valid BMP chars (before surrogates) */
		(code >= 0x20 && code <= 0xD7FF) ||

		/* valid BMP chars (after surrogates) */
		(code >= 0xE000 && code <= 0xFFFD) ||

		/* supplementary planes */
		(code >= 0x10000 && code <= 0x10FFFF)
	);
}
