// Tabs.List on Lynx: it holds its tabs and the indicator as they are written.
import { render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import TabsDemo from "./fixtures/tabs-demo.svelte";

describe("Tabs.List", () => {
	it("holds its tabs in order", async () => {
		await render(TabsDemo);
		const { children } = screen.getByTestId("list");
		expect(children.map((child) => child.attribute("data-testid"))).toEqual([
			"one",
			"two",
			"three",
			"indicator",
		]);
	});
});
