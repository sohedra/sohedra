import { afterAll, beforeAll, expect, it } from "@rstest/core";

import type { BundlePage } from "../helpers/bundle.ts";
import { TestApp } from "../helpers/test-app.ts";

const FILES = {
	"src/main.ts": `
		import { mountPage } from "@sohedra/svelte-lynx";

		import Page from "./Page.svelte";

		// The main thread draws at once. The background waits first, as for data it reads.
		if ("getJSContext" in lynx) {
			mountPage(Page);
		} else {
			setTimeout(() => mountPage(Page), 0);
		}
	`,
	"src/Page.svelte": `
		<script lang="ts">
			let count = $state(0);

			$effect(() => () => {
				throw new Error("The teardown threw.");
			});
		</script>

		<view class="counter" ontap={() => count++}><text>Count: {count}</text></view>
	`,
};

const app = new TestApp(FILES);
let page: BundlePage;

beforeAll(async () => {
	await app.build();
	page = app.openPage();
});

afterAll(() => app.remove());

// The tests below go on with this page one after the other.
it("takes over the first frame when the background calls mountPage late", async () => {
	expect(page.firstFrame).toContain("Count: 0");
	page.send("counter", "tap", {});
	await expect.poll(() => page.engine.markup()).toContain("Count: 1");
	expect(page.reported).toEqual([]);
});

it("reports what a teardown throws at a reload, and shows the new run", async () => {
	page.reload();
	await expect.poll(() => page.reported.map(String)).toEqual(["Error: The teardown threw."]);
	expect(page.engine.markup()).toContain("Count: 0");
});
