// A popup's layer: an overlay that lets a press through to the page wherever the popup isn't. A
// phone's overlay takes a touch only inside its child, so there the portal's view fills the screen
// and lets a tap through; on a desktop that view would take every press.
import { render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import PortalPage from "./fixtures/portal-page.svelte";

describe("PortalPopup", () => {
	it.each(["iOS", "Android", "Harmony"] as const)(
		"holds the popup in a view that fills the screen on %s",
		async (platform) => {
			await render(PortalPage, { systemInfo: { platform } });
			const holder = screen.getByTestId("holder");
			expect(holder).toHaveTextContent("Popup");
			// The phone's longer side: `100vh` would leave out what a bar over the page takes.
			expect(holder).toHaveStyle({ width: "844px", height: "844px" });
			expect(holder.attribute("event-through")).toBe(true);
			expect(holder.parent?.tag).toBe("overlay");
		},
	);

	it.each(["macOS", "windows", "Linux"] as const)(
		"holds the popup in a view that doesn't fill the screen on %s",
		async (platform) => {
			await render(PortalPage, { systemInfo: { platform } });
			const holder = screen.getByTestId("holder");
			expect(holder).toHaveTextContent("Popup");
			expect(holder.style("width")).toBeUndefined();
			expect(holder.attribute("event-through")).toBeUndefined();
			expect(holder.parent?.tag).toBe("overlay");
		},
	);

	it("shows its overlay only while the popup is mounted", async () => {
		const { rerender } = await render(PortalPage);
		const overlay = screen.getByTestId("holder").parent!;
		expect(overlay.attribute("visible")).toBe(true);
		await rerender({ mounted: false });
		expect(overlay.attribute("visible")).toBe(false);
	});

	it("puts the user's style after its own", async () => {
		await render(PortalPage, { props: { style: "height: 50vh" } });
		expect(screen.getByTestId("holder")).toHaveStyle({ width: "844px", height: "50vh" });
	});
});
