// `bind:this` on an element: Svelte 5.60 allows it with a custom renderer, and it binds the element's
// node, the one `{@attach}` gets.

import { expect, it } from "@rstest/core";

import BindThis from "../fixtures/threads/BindThis.svelte";
import { startSveltePage } from "./svelte-page.ts";

it("binds the element's node, and lets it go when the element goes", async () => {
	const handles: Record<string, unknown> = {};
	const page = startSveltePage(BindThis, { props: () => ({ handles }) });
	await page.settle();
	expect(handles["bound"]).toBeDefined();
	expect(handles["bound"]).toBe(handles["attached"]);

	page.engine.dispatch(page.byClass("hide"), { type: "tap" });
	await page.settle();
	expect(handles["bound"]).toBeNull();
	expect(page.errors).toEqual([]);
});
