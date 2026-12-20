import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";
import { compile } from "svelte/compiler";

import { lynxCss } from "../../src/build/lynx-css.ts";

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

describe("A build of an app with CSS", () => {
	let dir = "";
	let encoded = "";
	let mainThread = "";

	beforeAll(async () => {
		const root = path.resolve(import.meta.dirname, "../..");
		dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-css-")));
		fs.mkdirSync(path.join(dir, "src"));
		fs.mkdirSync(path.join(dir, "node_modules/@sohedra"), { recursive: true });
		fs.symlinkSync(root, path.join(dir, "node_modules/@sohedra/lynx-next"));
		fs.symlinkSync(path.join(root, "node_modules/svelte"), path.join(dir, "node_modules/svelte"));
		const files = {
			"main.ts": `
				import { mountPage } from "@sohedra/lynx-next";
				import "./file.css";
				import "./file.scss";
				import App from "./App.svelte";
				mountPage(App);`,
			"file.css": `@import "./imported.css"; .from-file { color: red; &.nested { color: teal } }`,
			"imported.css": ".imported { &.nested { color: navy } }",
			"names.module.css": ".box { color: lime; &.inner { color: gold } }",
			"file.scss": "$color: coral; .from-sass { color: $color; .in { color: khaki } }",
			"sass.module.scss": "$color: plum; .sass-box { color: $color }",
			"App.svelte": `
				<script>
					import names from "./names.module.css";
					import sass from "./sass.module.scss";
				</script>
				<view class="own"><text class={[names.box, sass["sass-box"]]}>x</text></view>
				<style>.own { color: blue !important; @media (min-width: 1px) { color: pink } }</style>`,
		};
		for (const [name, content] of Object.entries(files)) {
			fs.writeFileSync(path.join(dir, "src", name), content);
		}

		const output = path.join(dir, "dist");
		await promisify(execFile)(
			process.execPath,
			["tests/build/build-app.ts", "development", output, dir],
			{ cwd: root, env: { ...process.env, NODE_ENV: "development" } },
		);
		encoded = fs.readFileSync(`${output}.json`, "utf8");
		// Boundary: `build-app.ts` wrote the encoder's options there.
		mainThread = (JSON.parse(encoded) as { lepusCode: { root: string } }).lepusCode.root;
	}, 60_000);

	afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

	it("has the CSS of components, files, modules and Sass once", () => {
		const colors = [...encoded.matchAll(/"name":"color","value":"(\w+)/g)].map(
			([, color]) => color,
		);
		expect(colors).toHaveLength(10);
		expect(new Set(colors)).toEqual(
			new Set(["blue", "coral", "gold", "khaki", "lime", "navy", "pink", "plum", "red", "teal"]),
		);
		expect(mainThread).not.toContain("from-file");
		expect(mainThread).not.toContain("from-sass");
		expect(mainThread).not.toContain("min-width");
	});

	it("names a component's classes after its path in the app", () => {
		const filename = path.join(dir, "src/App.svelte");
		const { css } = compile(fs.readFileSync(filename, "utf8"), { filename, rootDir: dir });
		const [scope = ""] = /svelte-\w+/.exec(css?.code ?? "") ?? [];
		expect(scope).not.toBe("");
		expect(encoded).toContain(`"value":".own.${scope}"`);
	});

	it("writes out the nested rules of every file", () => {
		expect(encoded).toContain(`"value":".from-file.nested"`);
		expect(encoded).toContain(`"value":".imported.nested"`);
		expect(encoded).not.toContain(`"value":"&`);
	});

	it("gives both threads a CSS module's class names", () => {
		const boxes = /[\w-]+__(?:sass-)?box-[\w-]+/g;
		const names = new Set(mainThread.match(boxes));
		expect(names.size).toBe(2);
		for (const name of names) {
			expect(encoded).toContain(`"value":".${name}"`);
		}
	});

	it("turns on what Lynx leaves off by default", () => {
		expect(encoded).toContain(`"enableCSSRule":true`);
		expect(encoded).toContain(`"enableNewGesture":true`);
		expect(encoded).toContain(`"enableEventHandleRefactor":true`);
		expect(encoded).toContain(`"type":"MediaRule"`);
		expect(encoded).toContain(`"targetSdkVersion":"4.3"`);
	});
});
