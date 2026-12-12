// A popup's layer: an overlay that lets a press through to the page wherever the popup isn't. A
// phone's overlay takes a touch only inside its child, so there the popup sits in a child that fills
// the screen; on a desktop that child would take every press.
import { render } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import PortalPage from "./fixtures/portal-page.svelte";

/** The popup's layer and what holds the popup in it, on `platform`. */
async function layerOn(platform: string) {
	await render(PortalPage, { lynx: { systemInfo: { platform } } });
	const holder = byId("popup").parentElement!;
	return { holder, layer: holder.closest("overlay") };
}

describe("PortalPopup", () => {
	it.each(["iOS", "Android", "Harmony"])(
		"holds the popup in a view that fills the screen on %s",
		async (platform) => {
			const { holder, layer } = await layerOn(platform);
			expect(holder.tagName.toLowerCase()).toBe("view");
			expect(holder.classList.contains("viewport")).toBe(true);
			expect(holder.getAttribute("event-through")).not.toBeNull();
			expect(layer).not.toBeNull();
		},
	);

	it.each(["macOS", "windows", "Linux", "pc"])(
		"holds the popup in the overlay itself on %s",
		async (platform) => {
			expect((await layerOn(platform)).holder.tagName.toLowerCase()).toBe("overlay");
		},
	);
});
