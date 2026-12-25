import fs from "node:fs";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import type { BundlePage } from "../helpers/bundle.ts";
import { PACKAGE, TestApp } from "../helpers/test-app.ts";

const SVELTE = path.join(PACKAGE, "node_modules/svelte/src/internal");
/** The files of Svelte's that the build gives the two globals. */
const GIVEN = ["client/runtime.js", "shared/clone.js"];

it("Svelte reads EventTarget and structuredClone only in the files that the build gives them to", () => {
	const reading = fs
		.readdirSync(SVELTE, { recursive: true, encoding: "utf8" })
		.filter((file) => file.endsWith(".js"))
		.filter((file) => {
			const source = fs.readFileSync(path.join(SVELTE, file), "utf8");
			const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
			return /\b(?:EventTarget|structuredClone)\b/.test(code);
		})
		.map((file) => file.replaceAll(path.sep, "/"));
	expect(reading.sort()).toEqual(GIVEN);
});

const FILES = {
	"src/main.ts": `
		import { mountPage } from "@sohedra/svelte-lynx";

		import Page from "./Page.svelte";

		mountPage(Page);
	`,
	"src/Page.svelte": `
		<script lang="ts">
			class Point {
				x = 1;
			}

			const place = new Point();
			let state = $state({ when: new Date(5), rows: [[1], [2]], sizes: new Map([["a", 1]]) });
			let el = $state();
			let taps = $state(0);
			let updatedWith = $state("none");

			/** What a copy of the state has, and whether each part is a copy. */
			function described(): string {
				const copy = $state.snapshot({ ...state, place, el });
				const isCopied =
					copy.when !== state.when && copy.rows !== state.rows && copy.sizes !== state.sizes;
				const own = \`\${isCopied} \${copy.place !== place} \${copy.el === el}\`;
				return \`\${copy.when.getTime()} \${JSON.stringify(copy.rows)} \${copy.sizes.get("a")} \${copy.place.x} \${own}\`;
			}

			let copied = $state(described());

			$inspect(state).with(() => {});

			function tap() {
				taps++;
				state.rows.push([taps + 2]);
				copied = described();
			}

			function track(_element: unknown, _value: object) {
				return {
					update(value: { taps: number }) {
						updatedWith = String(value.taps);
					},
				};
			}

			const appSees = [typeof globalThis.EventTarget, typeof globalThis.structuredClone].join();
		</script>

		<view class="go" ontap={tap} use:track={{ taps, el }}><view bind:this={el}></view></view>
		<text>Copy: {copied}</text>
		<text>Updated with {updatedWith}</text>
		<text>App: {appSees}</text>
	`,
};

describe.each(["production", "development"] as const)(
	"A %s build on engines without them",
	(mode) => {
		const app = new TestApp(FILES);
		let page: BundlePage;

		beforeAll(async () => {
			await app.build(mode);
			page = app.openPage();
		});

		afterAll(() => app.remove());

		it("copies state in the first frame and in a tap, and updates an action", async () => {
			expect(page.firstFrame).toContain("Copy: 5 [[1],[2]] 1 1 true true true");

			page.send("go", "tap", {});

			await expect
				.poll(() => page.engine.markup())
				.toContain("Copy: 5 [[1],[2],[3]] 1 1 true true true");
			await expect.poll(() => page.engine.markup()).toContain("Updated with 1");
			expect(page.reported).toEqual([]);
		});

		it("leaves the app's own code without them", () => {
			expect(page.engine.markup()).toContain("App: undefined,undefined");
		});
	},
);
