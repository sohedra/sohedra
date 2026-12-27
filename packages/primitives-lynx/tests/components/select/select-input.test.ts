// Select.Input on Lynx: what is typed filters the items, by the names the root's `items` give them.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import SelectFilterDemo from "./fixtures/select-filter-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;
const NAMES = ["Apple", "Banana", "Açaí", "Beet", "Carrot"];
const listed = () => NAMES.filter(isShown);
const input = (value: string, detail = {}) =>
	fireEvent(byId("input"), "input", { value, ...detail });

async function draw(props: Record<string, unknown> = {}, platform?: "iOS" | "macOS") {
	const log: string[] = [];
	await render(SelectFilterDemo, {
		systemInfo: platform ? { platform } : {},
		props: { log, ...props },
	});
	return log;
}

describe("Select.Input", () => {
	it("lists what is typed, whatever its case and accents, and forgets it once closed", async () => {
		const log = await draw();
		await tap("trigger");
		expect(listed()).toEqual(NAMES);
		await input("AC");
		expect(listed()).toEqual(["Açaí"]);
		await tap("Açaí");
		expect(log).toEqual([
			"true:trigger-press",
			'"AC":input-change',
			'"Açaí":item-press',
			"false:item-press",
			'"":popup-close',
		]);
		await tap("trigger");
		expect(listed()).toEqual(NAMES);
	});

	it("hides a group it left no items in, and says that nothing is found", async () => {
		await draw({ defaultOpen: true });
		await input("beet");
		// The fake screen has no element that isn't displayed.
		expect([isShown("Fruit"), isShown("Vegetables")]).toEqual([false, true]);
		expect(isShown("empty")).toBe(false);
		await input("beetx");
		expect(byId("empty").text).toBe("Nothing");
	});

	it("takes the first match with the keyboard's confirm key, with `autoHighlight`", async () => {
		const log = await draw({ provider: { autoHighlight: true }, defaultOpen: true });
		await input("ba");
		await fireEvent(byId("input"), "confirm", { value: "ba" });
		expect(log).toContain('"Banana":item-press');
	});

	it("starts the list from the top as something is typed", async () => {
		await draw({ defaultOpen: true });
		const scrolls: unknown[] = [];
		hostApp.answer("scrollTo", (params) => void scrolls.push(params));
		await input("a");
		await fireEvent(byId("input"), "blur");
		expect(scrolls).toEqual([{ index: 0, smooth: false }]);
	});

	it("submits no form with nothing highlighted", async () => {
		const log = await draw({ defaultOpen: true });
		await input("ba");
		await fireEvent(byId("input"), "confirm", { value: "ba" });
		expect(log).toEqual(['"ba":input-change']);
	});

	it("waits for the end of a composition on iOS", async () => {
		await draw({ defaultOpen: true }, "iOS");
		await input("ba", { isComposing: true });
		expect(listed()).toEqual(NAMES);
		await input("ba", { isComposing: false });
		expect(listed()).toEqual(["Banana"]);
	});

	it("works on the list with a desktop's keys", async () => {
		const log = await draw({}, "macOS");
		await tap("trigger");
		const press = (key: string) => fireEvent(byId("input"), "keydown", { key });
		await press("ArrowDown");
		await press("ArrowDown");
		await press("Enter");
		expect(log).toEqual(["true:trigger-press", '"Banana":item-press', "false:item-press"]);
	});

	it("keeps focus when its close is canceled", async () => {
		const onOpenChange = (_: boolean, { reason, cancel }: { reason: string; cancel(): void }) => {
			if (reason === "focus-out") cancel();
		};
		await draw({ onOpenChange }, "macOS");
		await tap("trigger");
		const focused: unknown[] = [];
		hostApp.answer("setFocus", (_, element) => void focused.push(element));
		await fireEvent(byId("input"), "keydown", { key: "Tab", shiftKey: true });
		expect(focused).not.toContain(byId("trigger"));
	});

	it("throws outside a Select.FilterProvider", async () => {
		const { Select } = await import("../../../src/index.js");
		await expect(render(Select.Input)).rejects.toThrow(/Select\.FilterProvider/);
	});
});

describe("Select.Clear", () => {
	it("empties the text, not the value, and is there only with one", async () => {
		const log = await draw({ defaultValue: "Beet", defaultOpen: true });
		expect(isShown("clear")).toBe(false);
		await input("ba");
		await tap("clear");
		expect(log.at(-1)).toBe('"":clear-press');
		expect(listed()).toEqual(NAMES);
		expect(byId("value").text).toBe("Beet");
	});
});
