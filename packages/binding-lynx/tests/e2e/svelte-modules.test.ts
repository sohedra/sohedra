import { expect, it } from "@rstest/core";

import { TestApp } from "../helpers/test-app.ts";

/** An app of one component. */
function appOf(component: string): TestApp {
	return new TestApp({
		"src/main.ts": `
			import { mountPage } from "@sohedra/svelte-lynx";
			import App from "./App.svelte";
			mountPage(App);
		`,
		"src/App.svelte": component,
	});
}

it("animates with svelte/motion", async () => {
	const app = appOf(`
		<script>
			import { Spring, Tween } from "svelte/motion";
			const tween = new Tween(0, { duration: 50 });
			const spring = new Spring(0);
		</script>
		<view class="move" ontap={() => { tween.target = 100; spring.target = 10; }} />
		<text>at {tween.current}, {spring.current}.</text>
	`);
	const printed = await app.build();
	const page = app.openPage();
	expect(page.firstFrame).toContain("at 0, 0.");
	page.send("move", "tap", {});
	await expect.poll(() => page.engine.markup()).toContain("at 100, 10.");
	expect(page.reported).toEqual([]);
	expect(printed).not.toContain("MediaQuery");
	app.remove();
});

it("warns once of MediaQuery, which gives its fallback", async () => {
	const app = appOf(`
		<script>
			import { MediaQuery, SvelteMap } from "svelte/reactivity";
			const wide = new MediaQuery("min-width: 1px", true);
			const sizes = new SvelteMap([["wide", wide]]);
		</script>
		<text>{sizes.get("wide").current}</text>
	`);
	const printed = await app.build();
	expect(printed.match(/MediaQuery always gives its fallback on Lynx/g)).toHaveLength(1);
	expect(app.openPage().firstFrame).toContain("true");
	app.remove();
});

it("refuses svelte/reactivity/window, and says who imports it", async () => {
	const app = appOf(`
		<script>
			import { innerWidth } from "svelte/reactivity/window";
		</script>
		<text>{innerWidth.current}</text>
	`);
	const error: unknown = await app.build().catch((reason: unknown) => reason);
	expect(String(error)).toContain("svelte/reactivity/window needs a browser's window");
	expect(String(error)).toContain("App.svelte");
	app.remove();
});
