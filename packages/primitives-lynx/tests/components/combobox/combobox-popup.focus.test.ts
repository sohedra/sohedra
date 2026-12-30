import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId, drawDesktop, drawPhone, goBack, isShown, tap } from "../../kit/kit-combobox.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxLabelHelp from "./fixtures/combobox-label-help.svelte";
import type { PageApi } from "./fixtures/combobox-page.svelte";

holdTimers();

describe("Combobox's focus as it opens", () => {
	it("stays with an input beside the popup, however it was opened", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("input"));
		await later();
		expect([phone.keyboard, phone.moves]).toEqual(["input", []]);
	});

	it("goes to the element of `initialFocus`, or nowhere with it off", async () => {
		const api: PageApi = {};
		const initialFocus = vi.fn(() => api.save);
		const { desktop, rerender } = await drawDesktop({
			api,
			isInside: true,
			modal: true,
			popup: { initialFocus },
		});
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("save");
		expect(initialFocus).toHaveBeenCalledExactlyOnceWith("keyboard");
		api.root!.close();
		await later();
		await rerender({ popup: { initialFocus: false } });
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "trigger"]);
	});

	it("tells `initialFocus` of a phone's touch", async () => {
		const initialFocus = vi.fn(() => true);
		await drawPhone({ isInside: true, popup: { initialFocus } });
		await tap("trigger");
		await later();
		expect(initialFocus).toHaveBeenCalledExactlyOnceWith("touch");
	});

	it("goes on from the popup itself to the input", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowDown");
		await later();
		await desktop.focus(byId("popup"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
	});

	it("stays with the input on a click beside the items", async () => {
		for (const isInside of [false, true]) {
			const { desktop, unmount } = await drawDesktop({ isInside });
			await desktop.click(byId("trigger"));
			await later();
			for (const part of ["popup", "status", "Berlin"]) {
				await desktop.hold(byId(part));
				expect([part, desktop.focused]).toEqual([part, "input"]);
			}
			unmount();
		}
	});
});

describe("Combobox's focus once it has closed", () => {
	it.each([
		{ how: "Escape", close: "Escape" },
		{ how: "Enter on an item", close: "Enter" },
	])("goes back to the trigger after $how, with the input in the popup", async ({ close }) => {
		const { desktop } = await drawDesktop({ isInside: true });
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		await desktop.press(close);
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "trigger"]);
	});

	it("goes to the element of `finalFocus`, which hears what closed it", async () => {
		const api: PageApi = {};
		const finalFocus = vi.fn(() => api.save);
		const { desktop } = await drawDesktop({ api, popup: { finalFocus } });
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("save");
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith("keyboard");
	});

	it("moves nowhere with `finalFocus` off", async () => {
		const { phone } = await drawPhone({ isInside: true, popup: { finalFocus: false } });
		await phone.tap(byId("trigger"));
		await later();
		phone.moves.length = 0;
		await phone.tap(byId("Berlin"));
		await later();
		expect(phone.moves).toEqual([]);
	});

	it.each([
		{ how: "an item", close: () => tap("Berlin") },
		{ how: "a tap outside", close: () => tap("save") },
		{ how: "Back", close: () => goBack() },
	])("takes a phone's screen reader back to the trigger after $how", async ({ close }) => {
		const { phone } = await drawPhone({ isInside: true });
		await phone.tap(byId("trigger"));
		await later();
		phone.moves.length = 0;
		await close();
		await later();
		expect([isShown("popup"), phone.moves]).toEqual([false, ["reader:trigger"]]);
	});

	it("stays where the user has clicked on the page", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowDown");
		await later();
		await desktop.click(byId("page"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, null]);
	});

	it("stays where an item's own handler has moved it", async () => {
		const { desktop } = await drawDesktop({
			isInside: true,
			onItemTap: () => void desktop.focus(byId("save")),
		});
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "save"]);
	});
});

describe("A press on Combobox.Label", () => {
	it.each([
		{ isInside: false, control: "input" },
		{ isInside: true, control: "trigger" },
	])("gives the $control a desktop's focus and opens nothing", async ({ isInside, control }) => {
		const { desktop } = await drawDesktop({ isInside });
		await desktop.focus(byId("save"));
		await desktop.click(byId("label"));
		await later();
		expect([desktop.focused, isShown("popup")]).toEqual([control, false]);
	});

	it("opens a phone's keyboard for an input beside the popup, and nothing else", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("label"));
		expect([phone.keyboard, isShown("popup")]).toEqual(["input", false]);
	});

	it("opens the popup on a phone for an input in it, unless the combobox is off", async () => {
		const { log, phone, rerender } = await drawPhone({ isInside: true, disabled: true });
		await phone.tap(byId("label"));
		expect([log, isShown("popup")]).toEqual([[], false]);
		await rerender({ disabled: false });
		await phone.tap(byId("label"));
		expect(isShown("popup")).toBe(true);
	});

	it("leaves a button in the label its own press", async () => {
		await render(ComboboxLabelHelp, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.click(byId("help"));
		await later();
		expect([byId("help").text, desktop.focused]).toEqual(["Asked 1 times", null]);
	});
});
