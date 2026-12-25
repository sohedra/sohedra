import { describe, expect, it } from "@rstest/core";
import { compile } from "svelte/compiler";

import { lynxCss } from "../../src/build/loaders/css-loader.ts";

/** The CSS Lynx gets of a component with the classes `a` to `d`, its scope class written `.S`. */
function written(css: string): string {
	const markup = `<view class="a b c d"><text class="a b c d"><text class="a b c d">x</text></text></view>`;
	const compiled = compile(`${markup}<style>${css}</style>`, {
		css: "external",
		filename: "C.svelte",
	});
	const { code } = lynxCss(compiled.css?.code ?? "");
	return code
		.replaceAll(/\.svelte-[\w-]+/g, ".S")
		.replaceAll(/\s+/g, " ")
		.trim();
}

describe("A component's CSS", () => {
	it("gives each scoped selector the same number of scope classes", () => {
		expect(written(".a .b { top: 0 } .b.c { top: 1px }")).toBe(
			".a.S .b.S { top: 0; } .b.c.S.S { top: 1px; }",
		);
		expect(written(".a .b .c { top: 0 } .d { top: 1px }")).toBe(
			".a.S .b.S .c.S { top: 0; } .d.S.S.S { top: 1px; }",
		);
	});

	it("leaves global selectors without a scope class", () => {
		expect(written(":global(.x .y) { top: 0 }")).toBe(".x .y { top: 0; }");
	});

	it("writes a nested rule with each of its parents", () => {
		expect(written(".a, .b { top: 0; &.c { top: 1px } .d { top: 2px } left: 3px }")).toBe(
			[
				".a.S.S, .b.S.S { top: 0; }",
				".a.S.S.c, .b.S.S.c { top: 1px; }",
				".a.S .d.S, .b.S .d.S { top: 2px; }",
				".a.S.S, .b.S.S { left: 3px; }",
			].join(" "),
		);
	});

	it("moves a nested at-rule around the rule it is in", () => {
		expect(written(".a { @media (min-width: 1px) { top: 0; &.b { top: 1px } } }")).toBe(
			"@media (min-width: 1px) { .a.S { top: 0; } .a.S.b { top: 1px; } }",
		);
	});

	it("keeps at-rules that hold no rules of elements", () => {
		const fontFace = "@font-face { font-family: f; src: url(f.ttf) }";
		expect(written(fontFace)).toBe(fontFace);
		expect(written("@keyframes -global-k { from { top: 0 } }")).toBe(
			"@keyframes k { from { top: 0 } }",
		);
	});

	it("tells of selectors Lynx never matches", () => {
		const { warnings } = lynxCss(
			".a.svelte-x:first-child, .a::before, .a[b], .a:active:not(.b) { top: 0 }",
		);
		expect(warnings).toEqual([
			"Lynx never applies `.a:first-child`: it doesn't match :first-child.",
			"Lynx never applies `.a::before`: it doesn't match ::before.",
			"Lynx never applies `.a[b]`: it doesn't match attributes.",
		]);
	});
});

describe("A CSS file", () => {
	it("gets its nested rules written out", () => {
		expect(lynxCss(".a { top: 0; &.b { top: 1px } }").code).toBe(
			".a { top: 0; }\n.a.b { top: 1px; }\n",
		);
	});

	it("has no warning for escaped names and CSS modules", () => {
		const { warnings } = lynxCss(
			String.raw`.md\:flex, .w-\[1px\], :global(.a) :local(.b) { --empty: ; top: 0 }`,
		);
		expect(warnings).toEqual([]);
	});
});
