/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * A decimal number with optional sign, fraction and exponent (`1`, `-1.5`,
 * `.5`, `2e-3`).
 */
const NUMBER_RE = /^[-+]?(\d+(\.\d+)?|\.\d+)(e[-+]?\d+)?/i;

/**
 * Shift the decimal point of `value` by `exponent` places using the
 * decimal string representation, which avoids the binary rounding error
 * introduced by `value * 10 ** n`.
 */
function shift(value: number, exponent: number): number {
	const [ mantissa, exp = "0" ] = String(value).split("e");

	return Number(`${mantissa}e${Number(exp) + exponent}`);
}

const POW10 = Array.from({ length: 16 }, (_, i) => 10 ** i);

/**
 * Round a number to a given number of decimal places.
 *
 * Uses decimal exponent shifting instead of multiplication so values that
 * are exactly representable in decimal round as expected
 * (`round(1.005, 2) === 1.01`, where `Math.round(1.005 * 100) / 100` gives
 * `1`).
 * Halves are rounded away from zero, so the result is symmetric for negative
 * numbers (`round(-1.005, 2) === -1.01`). `-0` is normalized to `0`.
 * Non-finite input (`NaN`, `±Infinity`) is returned unchanged.
 *
 * @param value The number to round.
 * @param precision Number of decimal places (default `2`). Negative values
 *   round to tens, hundreds, …
 * @returns The rounded value.
 */
export function round(value: number, precision: number = 2): number {
	if (!Number.isFinite(value)) {
		return value;
	}

	const digits = Math.trunc(precision);
	const sign = value < 0 ? -1 : 1;
	const abs = Math.abs(value);

	// Fast path: away from a half the binary product rounds the same way as the
	// decimal shift, and an integer divided by an exact power of ten is the
	// correctly rounded decimal, just as parsing `${integer}e-digits` is.
	if (digits >= 0 && digits <= 15) {
		const p = abs * POW10[ digits ];

		if (p < 1e9 && Math.abs(p - Math.floor(p) - 0.5) > 1e-6) {
			const out = (sign * Math.round(p)) / POW10[ digits ];

			return out === 0 ? 0 : out;
		}
	}

	const rounded = shift(Math.round(shift(abs, digits)), -digits);
	const out = sign * rounded;

	return out === 0 ? 0 : out;
}

/**
 * Safe number parsing.
 *
 * @param value The value to parse
 * @param def The default value to return if `value` is `null` or `undefined`
 * @returns A number (ensured to be a finite number)
 */
export function num(value?: string | null, def = 0): number {
	if (!value) {
		return def;
	}

	const match = value.trim().match(NUMBER_RE);

	if (!match) {
		return def;
	}

	const out = Number(match[ 0 ]);

	/**
	 * Finite means the number is
	 * not `NaN` or `Infinity` (a real number).
	 */
	return Number.isFinite(out) ? out : def;
}
