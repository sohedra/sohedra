// Drawer's server HTML hydrated in the browser: a closed and a defaultOpen drawer's trigger,
// without a mismatch warning, then the drawer open.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import DrawerDemo from "./fixtures/drawer-demo.svelte";

/** The drawer the server renders. */
const DEMO = new URL("./fixtures/drawer-demo.svelte", import.meta.url);

describe("Drawer server rendering", () => {
	it("hydrates a closed drawer's trigger without warnings and opens it", async () => {
		const props = { rootProps: { defaultOpen: false } };
		const { before, after } = ssrHydration(
			DrawerDemo,
			props,
			await renderOnServer(DEMO, props),
			(container) => {
				const trigger = container.querySelector<HTMLElement>("button[aria-haspopup]")!;
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				trigger.click();
				flushSync();
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(trigger).toHaveAttribute("aria-controls", page.getByRole("dialog").element().id);
			},
		);
		expect(after).toEqual(before);
	});

	it("hydrates a defaultOpen drawer without warnings, then shows the popup", async () => {
		const props = { rootProps: { defaultOpen: true } };
		let shown = false;
		ssrHydration(DrawerDemo, props, await renderOnServer(DEMO, props), () => {
			flushSync();
			shown = page.getByRole("dialog").query() !== null;
		});
		expect(shown).toBe(true);
	});
});
