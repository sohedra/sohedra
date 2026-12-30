import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	tap,
	type DialogPageProps,
} from "../../kit/kit-dialog.js";
import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import DialogNested from "./fixtures/dialog-nested.svelte";
import type { DialogPageApi } from "./fixtures/dialog-page.svelte";
import DialogStartingWith from "./fixtures/dialog-starting-with.svelte";

holdTimers();

const isHeld = (id: string) => byId(id).attribute("accessibility-exclusive-focus") === true;

describe("Dialog's focus as it opens", () => {
	it("takes a screen reader to the first text, and opens no keyboard", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("trigger"));
		await later();
		expect([phone.moves, phone.keyboard]).toEqual([["reader:text"], null]);
	});

	it("goes to the text field of `initialFocus`, whose keyboard opens", async () => {
		const { api, phone, rerender } = await drawPhone();
		await rerender({ popup: { initialFocus: () => api.name } });
		await phone.tap(byId("trigger"));
		await later();
		expect([phone.moves, phone.keyboard]).toEqual([["keyboard:name"], "name"]);
	});

	it("goes to the first control on a desktop, so that Enter doesn't press the trigger again", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("name");
		await desktop.press("Enter");
		await desktop.press(" ");
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it.each([
		{ start: "steppers", first: "amount", what: "the text field, not the button before it" },
		{ start: "radios", first: "large", what: "the radio that is on" },
		{ start: "tabs", first: "font tab", what: "the tab that is open" },
		{ start: "toolbar", first: "zoom", what: "the first item that takes the focus" },
		{
			start: "a toolbar with a toggle",
			first: "bold",
			what: "an item that is off and still takes the focus",
		},
		{ start: "slider", first: "volume", what: "the thumb" },
		{ start: "fields", first: "name", what: "the first field that isn't off" },
		{ start: "chips", first: "people", what: "the text field, not a chip's button" },
		{ start: "a combobox", first: "person", what: "the text field, not the buttons before it" },
		{ start: "a list", first: "person", what: "the text field, not the items above it" },
		{ start: "nothing on", first: "close", what: "the first control that is on" },
	] as const)("goes to $what, in a dialog that starts with $start", async ({ start, first }) => {
		const log: string[] = [];
		await render(DialogStartingWith, {
			systemInfo: { platform: "macOS" },
			props: { start, log },
		});
		const desktop = startDesktop();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		await later();
		expect([desktop.focused, log]).toEqual([first, ["open"]]);
	});

	it("goes nowhere with `initialFocus` off", async () => {
		const { desktop } = await drawDesktop({ popup: { initialFocus: false } });
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("trigger");
	});

	it("leaves the focus with a field that took it by itself", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.focus(byId("name"));
		await later();
		expect(desktop.focused).toBe("name");
	});

	it.each([
		{ how: "a tap", input: "touch" },
		{ how: "a click", input: "mouse" },
		{ how: "a key", input: "keyboard" },
		{ how: "the app", input: "" },
	])("tells `initialFocus` of $how", async ({ how, input }) => {
		const initialFocus = vi.fn(() => false);
		const props: DialogPageProps = { open: false, popup: { initialFocus } };
		if (how === "a tap") {
			await drawPhone(props);
			await tap("trigger");
		} else {
			const { desktop, rerender } = await drawDesktop(props);
			if (how === "a click") {
				await desktop.click(byId("trigger"));
			} else if (how === "a key") {
				await desktop.press("Enter");
			} else {
				await rerender({ open: true });
			}
		}
		await later();
		expect(initialFocus).toHaveBeenCalledExactlyOnceWith(input);
	});
});

describe("Dialog's focus while it is open", () => {
	it.each([
		{ modal: true, held: true },
		{ modal: "trap-focus", held: true },
		{ modal: false, held: false },
	] as const)("keeps a screen reader in it with modal=$modal: $held", async ({ modal, held }) => {
		await drawPhone({ modal, defaultOpen: true });
		expect(isHeld("popup")).toBe(held);
	});

	it("lets a screen reader out once it is on its way out", async () => {
		await drawPhone({ defaultOpen: true, onOpenChange: (_, d) => d.preventUnmountOnClose() });
		await tap("close");
		expect([isShown("popup"), isHeld("popup")]).toEqual([true, false]);
	});

	it("stays in the popup when the app takes the focused control away", async () => {
		const { rerender } = await render(DialogNested, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await later();
		await desktop.focus(byId("more"));
		await later();
		await rerender({ hasMore: false });
		await later();
		expect(desktop.focused).toBe("popup");
	});

	it("is the popup's own when no control is in it, also after a click on its text", async () => {
		await render(DialogNested, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		for (const id of ["more", "most"]) {
			await desktop.click(byId(id));
			await later();
		}
		expect(desktop.focused).toBe("third popup");
		await desktop.click(byId("third text"));
		expect(desktop.focused).toBe("third popup");
	});
});

describe("Dialog's focus once it has closed", () => {
	it("takes a screen reader back to the trigger, and the keyboard goes with the popup", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("trigger"));
		await phone.tap(byId("name"));
		expect(phone.keyboard).toBe("name");
		phone.moves.length = 0;
		await goBack();
		await later();
		expect([phone.moves, phone.keyboard]).toEqual([["reader:trigger"], null]);
	});

	it("takes a screen reader back from a popup that stays mounted", async () => {
		const { phone } = await drawPhone({ keepMounted: true });
		await phone.tap(byId("trigger"));
		await later();
		phone.moves.length = 0;
		await goBack();
		await later();
		expect(phone.moves).toEqual(["reader:trigger"]);
	});

	it.each(["Escape", "Close"])("goes back to the trigger on a desktop after %s", async (how) => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.focus(byId("name"));
		if (how === "Escape") {
			await desktop.press("Escape");
		} else {
			await desktop.click(byId("close"));
		}
		await later();
		expect(desktop.focused).toBe("trigger");
	});

	it("goes back to what had it before the app opened the dialog", async () => {
		const { desktop, rerender } = await drawDesktop({ open: false });
		await desktop.focus(byId("save"));
		await rerender({ open: true });
		await later();
		expect(desktop.focused).toBe("name");
		await desktop.press("Escape");
		await later();
		expect(desktop.focused).toBe("save");
	});

	it("goes to the element of `finalFocus`, though a tap put it elsewhere", async () => {
		const api: DialogPageApi = {};
		const { phone } = await drawPhone({ api, popup: { finalFocus: () => api.save } });
		await phone.tap(byId("trigger"));
		await later();
		phone.moves.length = 0;
		await phone.tap(byId("close"));
		await later();
		expect(phone.moves).toEqual(["reader:save"]);
	});

	it("moves nowhere with `finalFocus` off", async () => {
		const { phone } = await drawPhone({ popup: { finalFocus: false } });
		await phone.tap(byId("trigger"));
		await later();
		phone.moves.length = 0;
		await phone.tap(byId("close"));
		await later();
		expect(phone.moves).toEqual([]);
	});

	it.each([
		{ how: "Close", close: () => tap("close") },
		{ how: "a tap outside", close: () => tap("backdrop") },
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
		{ key: "Escape", input: "keyboard" },
		{ key: "Enter", input: "keyboard" },
		{ key: null, input: "mouse" },
	])("tells `finalFocus` of the $input after $key on Close", async ({ key, input }) => {
		const finalFocus = vi.fn(() => true);
		const { desktop } = await drawDesktop({ popup: { finalFocus } });
		await desktop.press("Enter");
		await later();
		if (key) {
			await desktop.focus(byId("close"));
			await desktop.press(key);
		} else {
			await desktop.click(byId("close"));
		}
		await later();
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith(input);
	});

	it("goes to the page's field that a click outside landed on", async () => {
		const { desktop } = await drawDesktop({
			modal: false,
			hasBackdrop: false,
			hasViewport: false,
		});
		await desktop.press("Enter");
		await later();
		await desktop.click(byId("note"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "note"]);
	});
});

describe("The focus between a dialog and the one in it", () => {
	it("goes in, and back to the inner trigger, which the outer dialog still holds", async () => {
		await render(DialogNested);
		const phone = startPhone();
		await later();
		phone.moves.length = 0;
		await phone.tap(byId("more"));
		await later();
		expect([isHeld("popup"), isHeld("inner popup")]).toEqual([true, true]);
		await phone.tap(byId("inner close"));
		await later();
		expect(phone.moves).toEqual(["reader:inner title", "reader:more"]);
		expect(isHeld("popup")).toBe(true);
	});

	it("goes back to the outer trigger when the app closes both", async () => {
		const { rerender } = await render(DialogNested, {
			systemInfo: { platform: "macOS" },
			props: { defaultOpen: false, open: false },
		});
		const desktop = startDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("more"));
		await later();
		expect(desktop.focused).toBe("most");
		await rerender({ open: false });
		await later();
		expect(desktop.focused).toBe("trigger");
	});
});
