import path from "node:path";

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "@rstest/core";

import { HAS_ENGINE, RealPage } from "../helpers/real-engine.ts";
import { TestApp } from "../helpers/test-app.ts";

const FILES = {
	"src/main.ts": `
		import { mountPage } from "@sohedra/svelte-lynx";
		import Page from "./Page.svelte";
		mountPage(Page);
	`,
	"src/Page.svelte": `
		<script lang="ts">
			let count = $state(0);
			let width = $state(0);
			let fruits = $state(["apple", "banana", "cherry"]);
			const fail = () => {
				throw new Error("The handler threw.");
			};
		</script>

		<view class="box" ontap={() => count++} onlayoutchange={(event) => (width = event.detail.width)}>
			<text>Count: {count}</text>
		</view>
		<text>Width: {width}</text>
		<text ontap={() => fruits.reverse()}>Reverse</text>
		{#each fruits as fruit (fruit)}<text>{fruit}</text>{/each}
		<text ontap={fail}>Fail</text>

		<style>
			.box {
				margin: 10px 20px;
				width: 200px;
				height: 50px;
			}
		</style>
	`,
};

describe.skipIf(!HAS_ENGINE)("An app in Lynx's own engine", () => {
	const app = new TestApp(FILES);
	let page: RealPage;

	beforeAll(async () => {
		await app.build();
	});

	beforeEach(async () => {
		page = await RealPage.open(path.join(app.output, "main.lynx.bundle"));
	});

	afterEach(() => page.close());

	afterAll(() => app.remove());

	it("lays out the page by the component's CSS", async () => {
		expect(await page.box("view", "Count: 0")).toEqual({ x: 20, y: 10, width: 200, height: 50 });
		expect(page.reported).toEqual([]);
	});

	it("shows what a tap changes", async () => {
		await page.tap("Count: 0");
		await expect.poll(() => page.texts()).toContain("Count: 1");
	});

	it("hands the size Lynx gave an element to its handler", async () => {
		await expect.poll(() => page.texts()).toContain("Width: 200");
	});

	it("moves the elements of a keyed list", async () => {
		const above = await page.box("text", "apple");
		await page.tap("Reverse");
		await expect
			.poll(async () => (await page.texts()).slice(3, 6))
			.toEqual(["cherry", "banana", "apple"]);
		await expect.poll(async () => (await page.box("text", "cherry")).y).toBe(above.y);
	});

	it("reports what a handler throws, and goes on", async () => {
		await page.tap("Fail");
		await expect.poll(() => page.reported.join()).toContain("The handler threw.");
		await page.tap("Count: 0");
		await expect.poll(() => page.texts()).toContain("Count: 1");
	});
});
