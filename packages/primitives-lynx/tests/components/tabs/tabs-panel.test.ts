// Tabs.Panel on Lynx: only the active tab's panel renders, and a kept panel is hidden.
import { hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import TabsDemo from "./fixtures/tabs-demo.svelte";

/** The panels there are, also those `screen` leaves out: hidden ones. */
function panels(): unknown[] {
	const { parent } = screen.getByTestId("list");
	return parent!.children.slice(1).map((panel) => panel.attribute("data-testid"));
}

describe("Tabs.Panel", () => {
	it("renders the active tab's panel only", async () => {
		await render(TabsDemo);
		expect(screen.getByText("first panel")).toBeOnTheScreen();
		expect(panels()).toEqual(["panel-one"]);
		await userEvent.tap(screen.getByTestId("three"));
		expect(screen.getByText("third panel")).toBeOnTheScreen();
		expect(panels()).toEqual(["panel-three"]);
	});

	it("keeps a hidden panel mounted with `keepMounted`, not displayed", async () => {
		await render(TabsDemo, { props: { keepMounted: true } });
		const all = ["panel-one", "panel-two", "panel-three"];
		expect(panels()).toEqual(all);
		expect(screen.queryByText("third panel")).toBeNull();
		const first = screen.getByTestId("panel-one");
		await userEvent.tap(screen.getByTestId("three"));
		expect(panels()).toEqual(all);
		expect(screen.getByText("third panel")).toBeOnTheScreen();
		expect(first).toHaveStyle({ display: "none" });
	});

	it("leaves at once, also while Lynx hasn't said whether it animates", async () => {
		await render(TabsDemo);
		hostApp.answer("boundingClientRect", () => new Promise(() => {}));
		await userEvent.tap(screen.getByTestId("three"));
		expect(panels()).toEqual(["panel-three"]);
	});
});
