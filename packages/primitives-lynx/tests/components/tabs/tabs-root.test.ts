// Tabs.Root on Lynx: the value follows a change from outside.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import TabsDemo from "./fixtures/tabs-demo.svelte";

describe("Tabs.Root", () => {
	it("follows a value set from outside, then a tap", async () => {
		const { rerender } = await render(TabsDemo, { props: { value: "three" } });
		expect(screen.getByText("third panel")).toBeTruthy();
		await rerender({ value: "one" });
		expect(screen.getByText("first panel")).toBeTruthy();
		await fireEvent.tap(byId("three"));
		expect(screen.getByText("third panel")).toBeTruthy();
	});
});
