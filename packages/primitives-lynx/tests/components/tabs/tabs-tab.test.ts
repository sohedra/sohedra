// Tabs.Tab on Lynx: a tap activates it, and so do Enter and Space from a keyboard, which moves
// focus between tabs with the arrows; its content reads its state; a disabled tab stays inactive.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { lynxPlatform } from "../../../src/foundation/kernel/index.js";
import type { TabsRootChangeEventDetails, TabsTabValue } from "../../../src/index.js";
import TabsDemo from "./fixtures/tabs-demo.svelte";

describe("Tabs.Tab", () => {
	it("activates on a tap, and gives its content its state", async () => {
		const changes: { value: TabsTabValue; details: TabsRootChangeEventDetails }[] = [];
		await render(TabsDemo, { props: { changes } });
		expect(screen.getByTestId("one")).toHaveTextContent("ONE");
		await userEvent.tap(screen.getByRole("button", { name: "Three" }));
		expect(screen.getByTestId("three")).toHaveTextContent("THREE");
		expect(screen.getByTestId("one")).toHaveTextContent("One");
		expect(changes.map(({ value, details }) => [value, details.reason])).toEqual([
			["one", "initial"],
			["three", "none"],
		]);
	});

	it("stays inactive on a tap while disabled", async () => {
		await render(TabsDemo);
		await userEvent.tap(screen.getByTestId("two"));
		expect(screen.getByTestId("one")).toHaveTextContent("ONE");
		expect(screen.getByTestId("two")).toHaveTextContent("Two");
	});

	it("tells assistive technology it is a button, and which is on or disabled", async () => {
		await render(TabsDemo);
		const buttons = screen.getAllByRole("button");
		expect(buttons.map((tab) => [tab.text, tab.attribute("accessibility-traits")])).toEqual([
			["ONE", "button,selected"],
			["Two", "button,disabled"],
			["Three", "button"],
		]);
	});

	it("activates on Enter and on Space", async () => {
		await render(TabsDemo, { systemInfo: { platform: "macOS" } });
		await fireEvent(screen.getByTestId("three"), "keydown", { key: "Enter" });
		expect(screen.getByTestId("three")).toHaveTextContent("THREE");
		await fireEvent(screen.getByTestId("one"), "keydown", { key: " " });
		expect(screen.getByTestId("one")).toHaveTextContent("ONE");
	});

	it("moves focus to the next tab with an arrow key", async () => {
		await render(TabsDemo, { systemInfo: { platform: "macOS" } });
		const focused = vi.fn();
		hostApp.answer("setFocus", focused);
		const one = screen.getByTestId("one");
		await fireEvent(one, "focus");
		await fireEvent(one, "keydown", { key: "ArrowRight" });
		expect(focused.mock.calls).toEqual([[{ focus: true }, screen.getByTestId("two")]]);
		expect(one).toHaveTextContent("ONE");
	});

	it("records focus and its loss, and activates on focus when the list says so", async () => {
		await render(TabsDemo, {
			systemInfo: { platform: "macOS" },
			props: { activateOnFocus: true },
		});
		const three = screen.getByTestId("three");
		await fireEvent(three, "focus");
		expect(lynxPlatform.focus.record.element).not.toBeNull();
		expect(three).toHaveTextContent("THREE");
		await fireEvent(three, "blur");
		expect(lynxPlatform.focus.record.element).toBeNull();
	});

	it("renders with the user's id, and with one of its own without it", async () => {
		await render(TabsDemo, { props: { firstId: "mine" } });
		expect(screen.getByTestId("one").attribute("id")).toBe("mine");
		expect(screen.getByTestId("three").attribute("id")).toMatch(/^sohedra-/);
	});

	it("is known to the tabs' store by the user's id", async () => {
		await render(TabsDemo, { props: { firstId: "mine", ids: true } });
		expect(screen.getByTestId("ids")).toHaveTextContent("mine");
	});

	it("takes keyboard focus even while disabled", async () => {
		await render(TabsDemo, { systemInfo: { platform: "macOS" } });
		expect(screen.getByTestId("two").attribute("focusable")).toBe(true);
	});
});
