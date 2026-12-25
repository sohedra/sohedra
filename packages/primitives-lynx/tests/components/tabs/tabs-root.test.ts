// Tabs.Root on Lynx: the value follows a change from outside.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import TabsDemo from "./fixtures/tabs-demo.svelte";

describe("Tabs.Root", () => {
	it("follows a value set from outside, then a tap", async () => {
		const { rerender } = await render(TabsDemo, { props: { value: "three" } });
		expect(screen.getByText("third panel")).toBeOnTheScreen();
		await rerender({ value: "one" });
		expect(screen.getByText("first panel")).toBeOnTheScreen();
		await userEvent.tap(screen.getByTestId("three"));
		expect(screen.getByText("third panel")).toBeOnTheScreen();
	});
});
