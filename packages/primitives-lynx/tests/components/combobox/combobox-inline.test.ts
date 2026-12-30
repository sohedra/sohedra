import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	drawDesktop,
	drawField,
	drawPhone,
	fieldState,
	highlighted,
	isShown,
	items,
	selected,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";
import ComboboxDialogSearch from "./fixtures/combobox-dialog-search.svelte";

holdTimers();

const inline = { inline: true, open: true };

describe("Combobox with `inline`", () => {
	it("lists its items in the page, filters them and takes one", async () => {
		const { log } = await drawPhone(inline);
		expect(items()).toEqual(CITIES);
		await type("bo");
		expect(items()).toEqual(["Bologna"]);
		await tap("Bologna");
		await later();
		expect(log).toContain('"Bologna" item-press');
		expect(items()).toContain("Bologna");
	});

	it("shows its value's item as selected from the start", async () => {
		await drawPhone({ ...inline, defaultValue: "Berlin" });
		expect([selected(), highlighted()]).toEqual([["Berlin"], ["Berlin"]]);
		expect(byId("list")).toHaveStyle({ opacity: "1" });
	});

	it("moves with the keys, and takes with Enter", async () => {
		const { log, desktop } = await drawDesktop({ ...inline, multiple: true });
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Ankara"]);
		await desktop.press("Enter");
		expect([selected(), log.at(-1)]).toEqual([["Ankara"], '["Ankara"] item-press']);
	});

	it("stays open on a tap on its input, and closes on one beside it", async () => {
		const { log } = await drawPhone({ inline: true, defaultOpen: true });
		await tap("input");
		await later();
		expect(log).toEqual([]);
		await tap("save");
		expect(log).toEqual(["save", "close outside-press", "closed"]);
	});

	it("leaves the input its focus, and a phone's keyboard open, as an item is taken", async () => {
		const { phone, unmount } = await drawPhone({ ...inline, multiple: true });
		await phone.tap(byId("input"));
		await phone.tap(byId("Berlin"));
		expect([selected(), phone.keyboard]).toEqual([["Berlin"], "input"]);
		unmount();
		const { desktop } = await drawDesktop({ ...inline, multiple: true });
		await desktop.click(byId("Berlin"));
		expect([selected(), desktop.focused]).toEqual([["Berlin"], "input"]);
	});

	it.each([{ open: true }, { open: undefined }])(
		"has its field in use while the input has the focus, and touched after that, with %o",
		async (props) => {
			const { unmount } = await drawField({ inline: true, ...props });
			const phone = startPhone();
			expect(fieldState()).toBe("");
			await phone.tap(byId("input"));
			expect(fieldState()).toBe("focused");
			await phone.tap(byId("page"));
			expect(fieldState()).toBe("touched");
			unmount();
			await drawField({ inline: true, ...props }, "macOS");
			const desktop = startDesktop();
			await desktop.focus(byId("input"));
			expect(fieldState()).toBe("focused");
			await desktop.focus(byId("submit"));
			await later();
			expect(fieldState()).toBe("touched");
		},
	);

	it("has its field in use by the focus alone, whether its list is open or closed", async () => {
		const { rerender, unmount } = await drawField({ inline: true, open: false });
		await rerender({ open: true });
		expect(fieldState()).toBe("");
		unmount();
		await drawField({ inline: true, defaultOpen: true }, "macOS");
		const desktop = startDesktop();
		await desktop.focus(byId("input"));
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect([desktop.focused, fieldState()]).toEqual(["input", "dirty filled focused"]);
	});

	it("puts its highlight aside while the input hasn't the focus", async () => {
		const { desktop } = await drawDesktop(inline);
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.focus(byId("save"));
		await later();
		expect(highlighted()).toEqual([]);
		await desktop.focus(byId("input"));
		await later();
		expect(highlighted()).toEqual(["Athens"]);
	});
});

describe("An inline combobox in a dialog", () => {
	it("takes an item, closes the dialog and starts over the next time", async () => {
		await render(ComboboxDialogSearch, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.click(byId("open"));
		await later();
		await desktop.focus(byId("input"));
		await desktop.type("bo");
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect([isShown("dialog"), byId("open").text]).toEqual([false, "Bologna"]);
		await desktop.click(byId("open"));
		await later();
		expect([typed(), items()]).toEqual(["", CITIES]);
	});

	it("leaves Escape to the dialog", async () => {
		await render(ComboboxDialogSearch, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.click(byId("open"));
		await later();
		await desktop.focus(byId("input"));
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		expect(isShown("dialog")).toBe(false);
	});
});
