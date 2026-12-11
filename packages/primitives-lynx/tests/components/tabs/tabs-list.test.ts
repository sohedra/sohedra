// Tabs.List on Lynx: its content reads its state.
import { render } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import TabsDemo from "./fixtures/tabs-demo.svelte";

describe("Tabs.List", () => {
	it("holds its tabs in order", async () => {
		await render(TabsDemo);
		expect([...byId("list").children].map((child) => child.id)).toEqual([
			"one",
			"two",
			"three",
			"indicator",
		]);
	});
});
