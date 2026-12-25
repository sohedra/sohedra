import fs from "node:fs";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";
import { compile } from "svelte/compiler";

import { TestApp } from "../helpers/test-app.ts";

const FILES = {
	"src/main.ts": `
		import { mountPage } from "@sohedra/svelte-lynx";
		import "./file.css";
		import "./file.scss";
		import App from "./App.svelte";
		mountPage(App);`,
	"src/file.css": `@import "./imported.css"; .never:first-child { top: 0 } .from-file { color: red; &.nested { color: teal } }`,
	"src/imported.css": ".imported { &.nested { color: navy } }",
	"src/names.module.css": ".box { color: lime; &.inner { color: gold } }",
	"src/file.scss": "$color: coral; .from-sass { color: $color; .in { color: khaki } }",
	"src/sass.module.scss": "$color: plum; .sass-box { color: $color }",
	"src/App.svelte": `
		<script>
			import names from "./names.module.css";
			import sass from "./sass.module.scss";
		</script>
		<view class="own"><text class={[names.box, sass["sass-box"]]}>x</text></view>
		<style>.own { color: blue !important; @media (min-width: 1px) { color: pink } }</style>`,
};

describe("A build of an app with CSS", () => {
	const app = new TestApp(FILES);
	let encoded = "";
	let mainThread = "";
	let printed = "";

	beforeAll(async () => {
		printed = await app.build("development");
		({ encoded } = app);
		({ mainThread } = app.scripts);
	});

	afterAll(() => app.remove());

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

	it("warns of a selector that Lynx never matches", () => {
		expect(printed).toContain("Lynx never applies `.never:first-child`");
	});

	it("names a component's classes after its path in the app", () => {
		const filename = path.join(app.dir, "src/App.svelte");
		const { css } = compile(fs.readFileSync(filename, "utf8"), { filename, rootDir: app.dir });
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
		expect(encoded).toContain(`"enableCSSInlineVariables":true`);
		expect(encoded).toContain(`"enableEventHandleRefactor":true`);
		expect(encoded).toContain(`"type":"MediaRule"`);
		expect(encoded).toContain(`"targetSdkVersion":"4.3"`);
	});
});
