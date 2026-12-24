/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Seeded random shapes for fuzzing the boolean engine. */

export function rng(seed: number): () => number {
	let s = seed >>> 0 || 1;

	return () => {
		s ^= s << 13;
		s >>>= 0;
		s ^= s >>> 17;
		s ^= s << 5;
		s >>>= 0;

		return s / 4294967296;
	};
}

const f = (x: number) => Number(x.toFixed(3));

export function circle(cx: number, cy: number, r: number): string {
	return `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;
}

export function polygon(
	r: () => number,
	n: number,
	cx: number,
	cy: number,
	rad: number
): string {
	const pts: string[] = [];

	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + r() * 0.5;
		const d = rad * (0.4 + r() * 0.6);

		pts.push(`${f(cx + Math.cos(a) * d)} ${f(cy + Math.sin(a) * d)}`);
	}

	return `M${pts.join("L")}Z`;
}

/** Random cubic blob (may self-intersect when `wild`). */
export function blob(
	r: () => number,
	n: number,
	cx: number,
	cy: number,
	rad: number,
	wild = false
): string {
	const pts: Array<[ number, number ]> = [];

	for (let i = 0; i < n; i++) {
		const a = wild ? r() * Math.PI * 2 : (i / n) * Math.PI * 2;
		const d = rad * (0.3 + r() * 0.7);

		pts.push([ cx + Math.cos(a) * d, cy + Math.sin(a) * d ]);
	}

	let d = `M${f(pts[ 0 ][ 0 ])} ${f(pts[ 0 ][ 1 ])}`;

	for (let i = 0; i < n; i++) {
		const p = pts[ (i + 1) % n ];

		const c1 = [
			pts[ i ][ 0 ] + (r() - 0.5) * rad,
			pts[ i ][ 1 ] + (r() - 0.5) * rad
		];

		const c2 = [ p[ 0 ] + (r() - 0.5) * rad, p[ 1 ] + (r() - 0.5) * rad ];

		d += `C${f(c1[ 0 ])} ${f(c1[ 1 ])} ${f(c2[ 0 ])} ${f(c2[ 1 ])} ${f(p[ 0 ])} ${f(p[ 1 ])}`;
	}

	return d + "Z";
}

export function star(
	cx: number,
	cy: number,
	outer: number,
	inner: number,
	n: number,
	rot = 0
): string {
	const pts: string[] = [];

	for (let i = 0; i < n * 2; i++) {
		const a = rot + (i / (n * 2)) * Math.PI * 2;
		const d = i % 2 === 0 ? outer : inner;

		pts.push(`${f(cx + Math.cos(a) * d)} ${f(cy + Math.sin(a) * d)}`);
	}

	return `M${pts.join("L")}Z`;
}

/** A random shape from a mix of generators, inside a 100×100 box. */
export function randomShape(
	r: () => number
): { d: string; fillRule: "nonzero" | "evenodd" } {
	const cx = 20 + r() * 60;
	const cy = 20 + r() * 60;
	const rad = 15 + r() * 30;
	const k = Math.floor(r() * 6);
	const fillRule = r() < 0.3 ? "evenodd" : "nonzero";

	switch (k) {
		case 0: return {
			d: circle(cx, cy, rad),
			fillRule
		};
		case 1: return {
			d: polygon(r, 3 + Math.floor(r() * 7), cx, cy, rad),
			fillRule
		};
		case 2: return {
			d: blob(r, 3 + Math.floor(r() * 4), cx, cy, rad),
			fillRule
		};
		case 3: return {
			d: blob(r, 3 + Math.floor(r() * 4), cx, cy, rad, true),
			fillRule
		};
		case 4: return {
			d: star(
				cx,
				cy,
				rad,
				rad * (0.3 + r() * 0.4),
				5 + Math.floor(r() * 4),
				r()
			),
			fillRule
		};
		default: return {
			d: `${polygon(r, 5, cx, cy, rad)}${circle(cx + (r() - 0.5) * 10, cy + (r() - 0.5) * 10, rad * 0.3)}`,
			fillRule
		};
	}
}
