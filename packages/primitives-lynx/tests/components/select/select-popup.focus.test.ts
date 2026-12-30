import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	drawDesktop,
	drawField,
	drawPhone,
	goBack,
	isShown,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectLabelHelp from "./fixtures/select-label-help.svelte";
import SelectOpensDialog from "./fixtures/select-opens-dialog.svelte";
import type { PageApi } from "./fixtures/select-page.svelte";

holdTimers();

describe("Select's focus as it opens", () => {
	it("takes a screen reader to the selected item", async () => {
		const { phone } = await drawPhone({ defaultValue: "blue" });
		await tap("trigger");
		await later();
		expect(phone.moves).toEqual(["reader:Blue"]);
	});

	it("takes a screen reader to the first text of the popup without a value", async () => {
		const { phone } = await drawPhone({ item: { "data-testid": undefined } });
		await tap("trigger");
		await later();
		expect(phone.moves).toEqual(["reader:text"]);
	});

	it("goes to the selected item on a desktop", async () => {
		const { desktop } = await drawDesktop({ defaultValue: "blue" });
		await desktop.click(byId("trigger"));
		await later();
		expect(desktop.focused).toBe("Blue");
	});

	it("goes to the popup after a click without a value, so that the keys reach it", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		expect(desktop.focused).toBe("popup");
	});

	it("lets a screen reader out of the popup, though it is modal", async () => {
		await drawPhone({ defaultOpen: true });
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBeUndefined();
	});
});

describe("Select's focus once it has closed", () => {
	it("takes a screen reader back to the trigger, which it used to open it", async () => {
		const { phone } = await drawPhone();
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await tap("Green");
		await later();
		expect(phone.moves).toEqual(["reader:trigger"]);
	});

	it("goes back to the trigger after a choice with the mouse", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("Green"));
		await later();
		expect(desktop.focused).toBe("trigger");
	});

	it("goes to the element of `finalFocus`", async () => {
		const { api, desktop, rerender } = await drawDesktop();
		await rerender({ popup: { finalFocus: api.save } });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("save");
	});

	it("goes to the element that a function gives, which is asked once", async () => {
		const api: PageApi = {};
		const finalFocus = vi.fn(() => api.save);
		const { desktop } = await drawDesktop({ api, popup: { finalFocus } });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("save");
		expect(finalFocus).toHaveBeenCalledTimes(1);
	});

	it.each([true, null])("goes to the trigger when the function gives %s", async (answer) => {
		const { desktop } = await drawDesktop({ popup: { finalFocus: () => answer } });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("trigger");
	});

	it("moves nowhere with `finalFocus` off", async () => {
		const { phone } = await drawPhone({ popup: { finalFocus: false } });
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await tap("Green");
		await later();
		expect(phone.moves).toEqual([]);
	});

	it.each([
		{ how: "a choice with a finger", close: () => tap("Green") },
		{ how: "a tap outside", close: tapOutside },
		{ how: "Back", close: () => goBack() },
	])("tells `finalFocus` of a touch after $how", async ({ close }) => {
		const finalFocus = vi.fn(() => true);
		await drawPhone({ popup: { finalFocus } });
		await tap("trigger");
		await close();
		await later();
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith("touch");
	});

	it.each([
		{ how: "Escape", key: "Escape", input: "keyboard" },
		{ how: "Enter on an item", key: "Enter", input: "keyboard" },
		{ how: "a click on an item", key: null, input: "mouse" },
	])("tells `finalFocus` of the $input after $how", async ({ key, input }) => {
		const finalFocus = vi.fn(() => true);
		const { desktop } = await drawDesktop({ popup: { finalFocus } });
		await desktop.press("Enter");
		await later();
		if (key) {
			await desktop.press(key);
		} else {
			await desktop.click(byId("Green"));
		}
		await later();
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith(input);
	});

	it("takes a screen reader back to the trigger from a dialog that an item opened", async () => {
		await render(SelectOpensDialog);
		const phone = startPhone();
		await tap("trigger");
		await later();
		await tap("Other…");
		await later();
		await later();
		phone.moves.length = 0;
		await tap("done");
		await later();
		expect(isShown("dialog")).toBe(false);
		expect(phone.moves).toEqual(["reader:trigger"]);
	});

	// The items of a trigger that has had the focus stay on the page, hidden.
	it.each([
		{ item: "hidden with the popup", hasFocused: true },
		{ item: "gone with the popup", hasFocused: false },
	])("comes back to the trigger from such a dialog, its item $item", async ({ hasFocused }) => {
		await render(SelectOpensDialog, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		if (hasFocused) {
			await desktop.focus(byId("trigger"));
			await later();
		}
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press("End");
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), isShown("dialog")]).toEqual([false, true]);
		await desktop.click(byId("done"));
		await later();
		expect(desktop.focused).toBe("trigger");
	});

	it("takes a screen reader into that dialog, not to the trigger under it", async () => {
		await render(SelectOpensDialog);
		const phone = startPhone();
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await tap("Other…");
		await later();
		await later();
		expect(isShown("dialog")).toBe(true);
		expect(phone.moves.at(-1)).toBe("reader:text");
	});
});

describe("Focus that goes elsewhere as the select closes", () => {
	it.each([
		{ when: "as the tap on its button closes the select", item: null },
		{ when: "right after an item was taken", item: "Green" },
	])("stays in the field that a refused form sent it to $when", async ({ item }) => {
		await drawField({ hasOwner: true, modal: false });
		const phone = startPhone();
		await phone.tap(byId("trigger"));
		await later();
		if (item) {
			await phone.tap(byId(item));
		}
		await phone.tap(byId("submit"));
		await later();
		expect(isShown("popup")).toBe(false);
		expect(phone.keyboard).toBe("owner");
		expect(phone.moves.at(-1)).toBe("keyboard:owner");
	});
});

describe("Focus that an item's own handler moves", () => {
	it("stays there as the popup closes", async () => {
		const { desktop } = await drawDesktop({ onItemTap: () => void desktop.focus(byId("save")) });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(desktop.focused).toBe("save");
	});

	it("stays there in a select that takes several values, which closes for it", async () => {
		const { log, desktop } = await drawDesktop({
			multiple: true,
			onItemTap: () => void desktop.focus(byId("save")),
		});
		await desktop.press("Enter");
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("save");
		expect(log).toContain('["red"] item-press');
	});
});

describe("A press on Select.Label", () => {
	it("gives the trigger the focus and opens nothing", async () => {
		const { desktop } = await drawDesktop();
		await desktop.focus(byId("save"));
		await desktop.click(byId("label"));
		await later();
		expect(desktop.focused).toBe("trigger");
		expect(isShown("popup")).toBe(false);
	});

	it("leaves a button in the label its own press", async () => {
		await render(SelectLabelHelp, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.focus(byId("help"));
		await desktop.press("Enter");
		await desktop.click(byId("help"));
		await later();
		expect(byId("help").text).toBe("Asked 2 times");
		expect(desktop.focused).not.toBe("trigger");
	});

	it("opens the popup on a phone, which focuses no trigger", async () => {
		const { log } = await drawPhone();
		await tap("label");
		await later();
		expect([log, isShown("popup")]).toEqual([["open trigger-press", "opened"], true]);
	});

	it("closes a popup on a phone that leaves the page free, as a tap beside it does", async () => {
		const { log } = await drawPhone({ modal: false, defaultOpen: true });
		await later();
		log.length = 0;
		await tap("label");
		await later();
		expect([log, isShown("popup")]).toEqual([["close outside-press", "closed"], false]);
	});

	it.each([{ disabled: true }, { trigger: { disabled: true } }])(
		"opens nothing on a phone with %o",
		async (props) => {
			const { log } = await drawPhone(props);
			await tap("label");
			await later();
			expect([log, isShown("popup")]).toEqual([[], false]);
		},
	);

	it("does nothing while the select is off", async () => {
		const { desktop } = await drawDesktop({ disabled: true });
		await desktop.click(byId("label"));
		expect(desktop.focused).toBeNull();
	});
});
