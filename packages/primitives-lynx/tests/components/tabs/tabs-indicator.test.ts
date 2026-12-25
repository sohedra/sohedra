// Tabs.Indicator on Lynx: placed over the active tab from the boxes Lynx reports, following a tap
// and a new box; the user's style overrides the place.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import TabsDemo from "./fixtures/tabs-demo.svelte";

async function layOut(): Promise<void> {
	const boxes = {
		list: { left: 10, top: 100, width: 300, height: 40 },
		one: { left: 10, top: 100, width: 80, height: 40 },
		two: { left: 90, top: 100, width: 80, height: 40 },
		three: { left: 170, top: 100, width: 120, height: 40 },
	};
	for (const [id, box] of Object.entries(boxes)) {
		await fireEvent.layout(screen.getByTestId(id), box);
	}
}

describe("Tabs.Indicator", () => {
	it("sits over the active tab, and follows a tap", async () => {
		await render(TabsDemo);
		await layOut();
		const indicator = screen.getByTestId("indicator");
		const size = { width: "80px", height: "40px" };
		expect(indicator).toHaveStyle({ position: "absolute", left: "0px", top: "0px", ...size });
		expect(indicator).toHaveTextContent("width 80");
		await userEvent.tap(screen.getByTestId("three"));
		expect(indicator).toHaveStyle({ left: "160px", top: "0px", width: "120px" });
	});

	it("follows a new box for the active tab", async () => {
		await render(TabsDemo);
		await layOut();
		const box = { left: 20, top: 100, width: 60, height: 40 };
		await fireEvent.layout(screen.getByTestId("one"), box);
		const place = { left: "10px", top: "0px", width: "60px" };
		expect(screen.getByTestId("indicator")).toHaveStyle(place);
	});

	it("is hidden before Lynx reports the boxes, and takes the user's style after its place", async () => {
		await render(TabsDemo, { props: { indicatorStyle: "top: 36px; height: 4px" } });
		expect(screen.queryByTestId("indicator")).toBeNull();
		await layOut();
		const place = { left: "0px", top: "36px", width: "80px", height: "4px" };
		expect(screen.getByTestId("indicator")).toHaveStyle(place);
	});
});
