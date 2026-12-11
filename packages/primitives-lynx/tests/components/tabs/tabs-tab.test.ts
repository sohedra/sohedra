// Tabs.Tab on Lynx: a tap activates it and its content reads its state; a disabled tab stays
// inactive.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import type { TabsRootChangeEventDetails, TabsTabValue } from "../../../src/index.js";
import { byId } from "../../kit/kit-layout.js";
import TabsDemo from "./fixtures/tabs-demo.svelte";

describe("Tabs.Tab", () => {
	it("activates on a tap, and gives its content its state", async () => {
		const changes: { value: TabsTabValue; details: TabsRootChangeEventDetails }[] = [];
		await render(TabsDemo, { props: { changes } });
		expect(screen.getByText("ONE")).toBeTruthy();
		await fireEvent.tap(byId("three"));
		expect(screen.getByText("THREE")).toBeTruthy();
		expect(screen.getByText("One")).toBeTruthy();
		expect(changes.map(({ value, details }) => [value, details.reason])).toEqual([
			["one", "initial"],
			["three", "none"],
		]);
	});

	it("stays inactive on a tap while disabled", async () => {
		await render(TabsDemo);
		await fireEvent.tap(byId("two"));
		expect(screen.getByText("ONE")).toBeTruthy();
		expect(screen.getByText("Two")).toBeTruthy();
	});

	it("tells assistive technology it is a button, whatever its state", async () => {
		await render(TabsDemo);
		for (const id of ["one", "two", "three"]) {
			expect(byId(id).getAttribute("accessibility-traits")).toBe("button");
		}
	});
});
