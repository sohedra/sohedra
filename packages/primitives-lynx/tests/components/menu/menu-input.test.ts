// Menu.Input on Lynx: what is typed filters the items, by their labels, and a desktop's keys work on the
// list and on the submenus.

import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import MenuFilterDemo from "./fixtures/menu-filter-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;
const NAMES = ["Copy", "Crop", "Wrap", "size", "color", "Left"];
const listed = () => NAMES.filter(isShown);
const type = (value: string, id = "input") => fireEvent(byId(id), "input", { value });
const press = (key: string, id = "input") => fireEvent(byId(id), "keydown", { key });
const isHighlighted = (id: string) =>
	String(byId(id).attribute("class")).includes("ui-highlighted");

async function draw(props: Record<string, unknown> = {}, platform?: "macOS") {
	const log: string[] = [];
	await render(MenuFilterDemo, {
		systemInfo: platform ? { platform } : {},
		props: { log, ...props },
	});
	await tap("trigger");
	return log;
}

describe("Menu.Input", () => {
	it("lists what is typed, presses an item on a tap, and forgets the text once closed", async () => {
		const log = await draw();
		expect(listed()).toEqual(NAMES);
		await type("CR");
		expect(listed()).toEqual(["Crop"]);
		await tap("Crop");
		expect(log).toEqual([
			"menu:true:trigger-press",
			'"CR":input-change',
			"Crop",
			"menu:false:item-press",
			'"":popup-close',
		]);
		await tap("trigger");
		expect(listed()).toEqual(NAMES);
	});

	it("hides a group it left no items in, and says that nothing is found", async () => {
		await draw();
		await type("wr");
		// The fake screen has no element that isn't displayed.
		expect([isShown("Text"), isShown("Align")]).toEqual([true, false]);
		await type("wrx");
		expect([isShown("Text"), isShown("empty")]).toEqual([false, true]);
	});

	it("presses the first match with the keyboard's confirm key, with `autoHighlight`", async () => {
		const log = await draw({ provider: { autoHighlight: true } });
		await type("wr");
		await fireEvent(byId("input"), "confirm", { value: "wr" });
		expect(log).toContain("Wrap:true");
	});

	it("stays above its trigger as what is typed makes it shorter", async () => {
		await render(MenuFilterDemo);
		const [page, trigger] = [byId("page"), byId("trigger")];
		await fireEvent.layout(page, { left: 0, top: 0, width: 390, height: 844 });
		let height = 400;
		hostApp.answer("boundingClientRect", (_, element) => {
			if (element === page) return { left: 0, top: 0, width: 390, height: 844 };
			if (element === trigger) return { left: 24, top: 600, width: 160, height: 40 };
			return { left: 0, top: 0, width: 200, height };
		});
		await tap("trigger");
		const side = () => String(byId("positioner").attribute("class"));
		const report = () =>
			fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 200, height });
		await report();
		expect(side()).toContain("ui-side-top");
		height = 100;
		await type("cr");
		await report();
		expect(side()).toContain("ui-side-top");
	});

	it("opens a submenu from what is listed, which filters its own items", async () => {
		const log = await draw();
		await type("col");
		await tap("color");
		await type("bl", "color-input");
		expect(["Amber", "Blue", "Coral"].filter(isShown)).toEqual(["Blue"]);
		await tap("Blue");
		expect(log).toContain("Blue");
		expect([isShown("popup"), isShown("color-popup")]).toEqual([false, false]);
	});

	it("closes a submenu once the text drops its trigger", async () => {
		await draw();
		await tap("size");
		await type("si");
		expect(isShown("size-popup")).toBe(true);
		await type("six");
		expect([isShown("size-popup"), isShown("size")]).toEqual([false, false]);
	});

	it("works on the list and the submenus with a desktop's keys", async () => {
		const log = await draw({}, "macOS");
		await type("size");
		await press("ArrowDown");
		await press("Enter");
		await expect.poll(() => isHighlighted("Small")).toBe(true);
		await fireEvent(byId("Small"), "keydown", { key: "ArrowLeft" });
		expect([isShown("size-popup"), isHighlighted("size")]).toEqual([false, true]);
		await type("");
		await type("color");
		await press("ArrowDown");
		await press("Enter");
		await press("ArrowLeft", "color-input");
		expect([isShown("color-popup"), isHighlighted("color")]).toEqual([false, true]);
		await press("Tab");
		expect(log).not.toContain("menu:false:focus-out");
	});

	it("goes into a submenu with an arrow while there is no text", async () => {
		await draw({}, "macOS");
		for (let step = 0; step < 4; step += 1) await press("ArrowDown");
		expect(isHighlighted("size")).toBe(true);
		await press("ArrowRight");
		expect(isShown("size-popup")).toBe(true);
	});

	it("keeps focus when its close is canceled", async () => {
		const onOpenChange = (_: boolean, { reason, cancel }: { reason: string; cancel(): void }) => {
			if (reason === "focus-out") cancel();
		};
		await draw({ onOpenChange }, "macOS");
		const focused: unknown[] = [];
		hostApp.answer("setFocus", (_, element) => void focused.push(element));
		await fireEvent(byId("input"), "keydown", { key: "Tab", shiftKey: true });
		expect(focused).not.toContain(byId("trigger"));
	});

	it("throws outside a Menu.FilterProvider", async () => {
		const { Menu } = await import("../../../src/index.js");
		await expect(render(Menu.Input)).rejects.toThrow(/Menu\.FilterProvider/);
	});
});

describe("Menu.Clear", () => {
	it("empties the text, and is there only with one", async () => {
		const log = await draw();
		expect(isShown("clear")).toBe(false);
		await type("wr");
		await tap("clear");
		expect(log.at(-1)).toBe('"":clear-press');
		expect(listed()).toEqual(NAMES);
	});
});
