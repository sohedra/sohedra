// Tabs.Indicator on Lynx: placed over the active tab from the boxes Lynx reports, following a tap
// and a new box; the user's style overrides the place.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId, report } from "../../kit/kit-layout.js";
import TabsDemo from "./fixtures/tabs-demo.svelte";

async function layOut(): Promise<void> {
	await report(byId("list"), { left: 10, top: 100, width: 300, height: 40 });
	await report(byId("one"), { left: 10, top: 100, width: 80, height: 40 });
	await report(byId("two"), { left: 90, top: 100, width: 80, height: 40 });
	await report(byId("three"), { left: 170, top: 100, width: 120, height: 40 });
}

const style = () => byId("indicator").getAttribute("style");

describe("Tabs.Indicator", () => {
	it("sits over the active tab, and follows a tap", async () => {
		await render(TabsDemo);
		await layOut();
		await vi.waitFor(() =>
			expect(style()).toBe("position: absolute; left: 0px; top: 0px; width: 80px; height: 40px"),
		);
		expect(screen.getByText("width 80")).toBeTruthy();
		await fireEvent.tap(byId("three"));
		await vi.waitFor(() => expect(style()).toContain("left: 160px; top: 0px; width: 120px"));
	});

	it("follows a new box for the active tab", async () => {
		await render(TabsDemo);
		await layOut();
		await report(byId("one"), { left: 20, top: 100, width: 60, height: 40 });
		await vi.waitFor(() => expect(style()).toContain("left: 10px; top: 0px; width: 60px"));
	});

	it("is hidden before Lynx reports the boxes, and takes the user's style after its place", async () => {
		await render(TabsDemo, {
			props: { indicatorStyle: "top: 36px; height: 4px" },
		});
		expect(style()).toContain("display: none");
		await layOut();
		await vi.waitFor(() =>
			expect(style()).toBe("position: absolute; left: 0px; top: 36px; width: 80px; height: 4px"),
		);
	});
});
