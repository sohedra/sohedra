// Tabs.Panel on Lynx: only the active tab's panel renders, and a kept panel is hidden.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import TabsDemo from "./fixtures/tabs-demo.svelte";

describe("Tabs.Panel", () => {
	it("renders the active tab's panel only", async () => {
		await render(TabsDemo);
		expect(screen.getByText("first panel")).toBeTruthy();
		expect(screen.queryByText("third panel")).toBeNull();
		await fireEvent.tap(byId("three"));
		expect(screen.queryByText("first panel")).toBeNull();
		expect(screen.getByText("third panel")).toBeTruthy();
	});

	it("keeps a hidden panel mounted with `keepMounted`, not displayed", async () => {
		await render(TabsDemo, { props: { keepMounted: true } });
		expect(byId("panel-three").getAttribute("style")).toBe("display: none");
		await fireEvent.tap(byId("three"));
		expect(byId("panel-three").getAttribute("style") ?? "").not.toContain("display");
		expect(byId("panel-one").getAttribute("style")).toBe("display: none");
	});
});
