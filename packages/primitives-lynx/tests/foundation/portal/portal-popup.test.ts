// A popup's layer: an overlay that lets a press through to the page wherever the popup isn't. A
// phone's overlay takes a touch only inside its child, so there the portal's view fills the screen
// and lets a tap through; on a desktop that view would take every press.
import { render } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import PortalPage from "./fixtures/portal-page.svelte";

/** The popup's layer and the portal's view that holds the popup, on `platform`. */
async function layerOn(platform: string) {
	await render(PortalPage, { lynx: { systemInfo: { platform } } });
	const holder = byId("popup").parentElement!;
	return { holder, style: holder.getAttribute("style") ?? "", layer: holder.closest("overlay") };
}

describe("PortalPopup", () => {
	it.each(["iOS", "Android", "Harmony"])(
		"holds the popup in a view that fills the screen on %s",
		async (platform) => {
			const { holder, style, layer } = await layerOn(platform);
			expect(holder.id).toBe("holder");
			expect(style).toContain("width: 100vw; height: 100vh");
			expect(holder.getAttribute("event-through")).not.toBeNull();
			expect(layer).not.toBeNull();
		},
	);

	it.each(["macOS", "windows", "Linux", "pc"])(
		"holds the popup in a view that doesn't fill the screen on %s",
		async (platform) => {
			const { holder, style, layer } = await layerOn(platform);
			expect(holder.id).toBe("holder");
			expect(style).not.toContain("100vw");
			expect(holder.getAttribute("event-through")).toBeNull();
			expect(holder.parentElement).toBe(layer);
		},
	);

	it("puts the user's style after its own", async () => {
		const { style } = await layerOn("iOS");
		expect(style.endsWith("padding: 4px")).toBe(true);
	});
});
