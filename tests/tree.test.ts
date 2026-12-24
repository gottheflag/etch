/**
 * Copyright (c) Got The Flag (GTF)
 * SPDX-License-Identifier: Apache-2.0
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTree, serializeTree } from "../src/svg/tree/index.js";

/**
 * Drop source positions and spellings so trees parsed from different text
 * compare equal.
 */
function stripPositions(node: unknown): unknown {
	if (Array.isArray(node)) {
		return node.map(stripPositions);
	}

	if (!node || typeof node !== "object") {
		return node;
	}

	const out: Record<string, unknown> = {};

	for (const [ key, value ] of Object.entries(node)) {
		// `raw` keeps the source spelling of entities, which serialization
		// normalizes.
		if (key === "offset"
			|| key === "position"
			|| key === "line"
			|| key === "column"
			|| key === "raw") {
			continue;
		}

		out[ key ] = stripPositions(value);
	}

	return out;
}

/** parse → serialize → parse must yield the same tree. */
function roundtrip(svg: string): void {
	const first = parseTree(svg);

	first.diagnostics = [];

	const second = parseTree(serializeTree(first));

	second.diagnostics = [];
	assert.deepEqual(stripPositions(second), stripPositions(first));
}

const CASES: string[] = [
	`
<svg>
    <rect x="10" y="20"/>
</svg>
`,
	`
<svg>
    <rect x='10' y="20"/>
</svg>
`,
	`
<svg>
    <text>a &lt; b &amp; c</text>
</svg>
`,
	`
<svg>
    <rect title="a &quot; b &amp; c"/>
</svg>
`,
	`
<!-- hello -->
<svg>
    <!-- world -->
</svg>
`,
	`
<svg>
    <style><![CDATA[
        .a::before {
            content: "</style>";
        }
    ]]></style>
</svg>
`,
	`
<svg>
    <script>
        if (a < b) {
            console.log("</script>");
        }
    </script>
</svg>
`,
	`
<svg xmlns:xlink="x">
    <xlink:path/>
</svg>
`,
	`
<svg>
    <g>
        <g>
            <g>
                <path d="M0 0"/>
            </g>
        </g>
    </g>
</svg>
`,
	`
<svg>
    <rect
        x="10"
        y="20"
        width="30"
    />
</svg>
`,
	`
<svg>
    <rect x = "10" y= "20" />
</svg>
`,
	`
	<svg><g><path></svg>
`,
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000" width="1000" height="1000" style="background:black"><defs><radialGradient id="g"><stop offset="0%" stop-color="#fff"/><stop offset="20%" stop-color="#0ff"/><stop offset="40%" stop-color="#f0f"/><stop offset="60%" stop-color="#00f"/><stop offset="100%" stop-color="#000"/><animateTransform attributeName="gradientTransform" type="rotate" from="0" to="360" dur="12s" repeatCount="indefinite"/></radialGradient><filter id="warp" x="-200%" y="-200%" width="400%" height="400%"><feTurbulence type="fractalNoise" baseFrequency="0.003 0.007" numOctaves="5" seed="8" result="noise"><animate attributeName="baseFrequency" values="0.002 0.006;0.02 0.01;0.002 0.006" dur="20s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="noise" scale="120"><animate attributeName="scale" values="50;180;50" dur="12s" repeatCount="indefinite"/></feDisplacementMap><feGaussianBlur stdDeviation="1.5"/></filter><g id="branch"><path d="M0 0 C30 -120 120 -120 150 0 C180 120 270 120 300 0" fill="none" stroke="url(#g)" stroke-width="2"><animate attributeName="stroke-width" values="1;5;1" dur="4s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" values="0 0 0;360 0 0" dur="10s" repeatCount="indefinite"/></path><use href="#branch" transform="translate(300 0) scale(0.72) rotate(33)"/><use href="#branch" transform="translate(300 0) scale(0.72) rotate(-33)"/></g></defs><g filter="url(#warp)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="30s" repeatCount="indefinite"/><use href="#branch" transform="rotate(0)"/><use href="#branch" transform="rotate(10)"/><use href="#branch" transform="rotate(20)"/><use href="#branch" transform="rotate(30)"/><use href="#branch" transform="rotate(40)"/><use href="#branch" transform="rotate(50)"/><use href="#branch" transform="rotate(60)"/><use href="#branch" transform="rotate(70)"/><use href="#branch" transform="rotate(80)"/><use href="#branch" transform="rotate(90)"/><use href="#branch" transform="rotate(100)"/><use href="#branch" transform="rotate(110)"/><use href="#branch" transform="rotate(120)"/><use href="#branch" transform="rotate(130)"/><use href="#branch" transform="rotate(140)"/><use href="#branch" transform="rotate(150)"/><use href="#branch" transform="rotate(160)"/><use href="#branch" transform="rotate(170)"/><use href="#branch" transform="rotate(180)"/><use href="#branch" transform="rotate(190)"/><use href="#branch" transform="rotate(200)"/><use href="#branch" transform="rotate(210)"/><use href="#branch" transform="rotate(220)"/><use href="#branch" transform="rotate(230)"/><use href="#branch" transform="rotate(240)"/><use href="#branch" transform="rotate(250)"/><use href="#branch" transform="rotate(260)"/><use href="#branch" transform="rotate(270)"/><use href="#branch" transform="rotate(280)"/><use href="#branch" transform="rotate(290)"/><use href="#branch" transform="rotate(300)"/><use href="#branch" transform="rotate(310)"/><use href="#branch" transform="rotate(320)"/><use href="#branch" transform="rotate(330)"/><use href="#branch" transform="rotate(340)"/><use href="#branch" transform="rotate(350)"/></g><circle r="120" fill="url(#g)" opacity="0.6"><animate attributeName="r" values="80;160;80" dur="6s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.2;1;0.2" dur="4s" repeatCount="indefinite"/></circle></g><g stroke="white" stroke-opacity="0.08" fill="none"><path d="M-500 0 Q0 -500 500 0 T1500 0"><animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="18s" repeatCount="indefinite"/></path><path d="M-500 0 Q0 500 500 0 T1500 0"><animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="12s" repeatCount="indefinite"/></path></g></svg>`,
	`<rect title='a " b & c'/>`,
	`<text>a &lt; b &amp;&amp; c &gt; d</text>`,
	`<?xml version="1.0"?>
<svg/>`,
	`<svg>
<g>
<path/>
</g>
</svg>`,
	`<text>&#65;</text>`,
	`<text>&#x41;</text>`,
	`<text>&amp;</text>`,
	`<svg><<`,
	`<svg x="`,
	`<svg><!--`,
	`<svg><?xml`,
	`<svg><</svg>`,
	`<text>& hello</text>`,
	`&#;
&#x;
&#xZZ;`,
	`<![CDATA[`,
	`<1svg/>`,
	`<rect x="1" x="2"/>`,
	`<text>&hello;</text>`,
	`<style>
.a::before {
    content: "</style>";
}
</style>`,
	`<script>
if (a < b && c > d) {
    console.log("</script>");
}
</script>`,
	`<script>
const x = '"</script>';
</script>`,
	`<script><![CDATA[
if (a < b) {}
]]></script>`
];

for (const [ i, svg ] of CASES.entries()) {
	test(
		`tree round-trip #${i + 1}: ${JSON.stringify(svg.trim().slice(0, 40))}`,
		() => roundtrip(svg)
	);
}

test("comments containing `--` are written as well-formed XML, stably", () => {
	// XML forbids `--` inside a comment (and a final `-`): the parser accepts
	// it with a
	// warning, the serializer breaks it up, and a second round trip changes
	// nothing more.
	for (const [ input, text ] of [
		[ "<!-- a -- b -->", " a - - b " ],
		[ "<!--a---b-->", "a- - -b" ],
		[ "<!-- tail--->", " tail- " ]
	] as const) {
		const once = serializeTree(parseTree(input));

		const body = once.slice(
			once.indexOf("<!--") + 4,
			once.lastIndexOf("-->")
		);

		assert.ok(
			!body.includes("--") && !body.endsWith("-"),
			`well-formed: ${once}`
		);
		assert.equal(body, text);
		assert.equal(serializeTree(parseTree(once)), once);
	}
});
