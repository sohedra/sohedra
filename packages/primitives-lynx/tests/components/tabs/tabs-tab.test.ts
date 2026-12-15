// Tabs.Tab on Lynx: a tap activates it, and so do Enter and Space from a keyboard, which moves
// focus between tabs with the arrows; its content reads its state; a disabled tab stays inactive.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { lynxPlatform } from "../../../src/foundation/kernel/index.js";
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

	it("activates on Enter and on Space", async () => {
		await render(TabsDemo);
		await fireEvent.keydown(byId("three"), { key: "Enter" });
		expect(screen.getByText("THREE")).toBeTruthy();
		await fireEvent.keydown(byId("one"), { key: " " });
		expect(screen.getByText("ONE")).toBeTruthy();
	});

	it("moves focus to the next tab with an arrow key", async () => {
		const { lynx } = await render(TabsDemo);
		await fireEvent.focus(byId("one"));
		await fireEvent.keydown(byId("one"), { key: "ArrowRight" });
		const focused = lynx.invocations.filter(({ method }) => method === "setFocus");
		expect(focused.map(({ element }) => element.id)).toEqual(["two"]);
		expect(screen.getByText("ONE")).toBeTruthy();
	});

	it("records focus and its loss, and activates on focus when the list says so", async () => {
		await render(TabsDemo, { props: { activateOnFocus: true } });
		await fireEvent.focus(byId("three"));
		expect(lynxPlatform.focus.record.element).not.toBeNull();
		expect(screen.getByText("THREE")).toBeTruthy();
		await fireEvent.blur(byId("three"));
		expect(lynxPlatform.focus.record.element).toBeNull();
	});

	it("takes keyboard focus even while disabled", async () => {
		await render(TabsDemo);
		expect(byId("two").getAttribute("focusable")).toBe("true");
	});
});
