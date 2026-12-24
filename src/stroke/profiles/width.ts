/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import type { WidthProfile, Half, WidthStop } from "../types.js";

/** Evaluate a width profile at `at` (0–1) as `[left, right]` half widths. */
export function widthAt(
	profile: WidthProfile,
	at: number,
	interpolation: "linear" | "smooth" = "smooth"
): Half {
	if (typeof profile === "number") {
		return [ profile / 2, profile / 2 ];
	}

	if (typeof profile === "function") {
		const w = profile(at);

		return typeof w === "number" ? [ w / 2, w / 2 ] : [ w[ 0 ], w[ 1 ] ];
	}

	const stops = [ ...profile ].sort((a, b) => a.at - b.at);

	if (stops.length === 0) {
		return [ 0.5, 0.5 ];
	}

	const half = (s: WidthStop): Half => [
		s.left ?? s.width / 2,
		s.right ?? s.width / 2
	];

	if (at <= stops[ 0 ].at) {
		return half(stops[ 0 ]);
	}

	if (at >= stops[ stops.length - 1 ].at) {
		return half(stops[ stops.length - 1 ]);
	}

	let k = 0;

	while (stops[ k + 1 ].at < at) {
		k++;
	}

	const a = stops[ k ];
	const b = stops[ k + 1 ];
	const u = b.at > a.at ? (at - a.at) / (b.at - a.at) : 0;

	if (interpolation === "linear") {
		const ha = half(a);
		const hb = half(b);

		return [
			ha[ 0 ] + (hb[ 0 ] - ha[ 0 ]) * u,
			ha[ 1 ] + (hb[ 1 ] - ha[ 1 ]) * u
		];
	}

	// Monotone cubic Hermite (Fritsch–Carlson) per side: smooth, never
	// overshoots.
	const side = (i: 0 | 1) => {
		const ys = stops.map(s => half(s)[ i ]);
		const xs = stops.map(s => s.at);

		const slope = (j: number) => (ys[ j + 1 ] - ys[ j ]) / Math.max(
			xs[ j + 1 ] - xs[ j ],
			1e-12
		);

		const tangent = (j: number) => {
			if (j === 0) {
				return slope(0);
			}

			if (j === ys.length - 1) {
				return slope(j - 1);
			}

			const s0 = slope(j - 1);
			const s1 = slope(j);

			return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1);
		};

		const dx = xs[ k + 1 ] - xs[ k ];
		const m0 = tangent(k) * dx;
		const m1 = tangent(k + 1) * dx;
		const u2 = u * u;
		const u3 = u2 * u;

		return (2 * u3 - 3 * u2 + 1) * ys[ k ]
			+ (u3 - 2 * u2 + u) * m0
			+ (-2 * u3 + 3 * u2) * ys[ k + 1 ]
			+ (u3 - u2) * m1;
	};

	return [ Math.max(0, side(0)), Math.max(0, side(1)) ];
}
