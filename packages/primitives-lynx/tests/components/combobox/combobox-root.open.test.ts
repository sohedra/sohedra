import { render, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	chips,
	classesOf,
	cover,
	drawDesktop,
	drawPhone,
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
import ComboboxGroupControls from "./fixtures/combobox-group-controls.svelte";
import ComboboxOwned, { type OwnedComboboxApi } from "./fixtures/combobox-owned.svelte";

holdTimers();

describe("Combobox opened on a phone", () => {
	it("opens on a tap on its input, whose keyboard comes too, and takes the item tapped", async () => {
		const { log, phone } = await drawPhone();
		await phone.tap(byId("input"));
		await later();
		expect(items()).toEqual(CITIES);
		expect([phone.keyboard, highlighted()]).toEqual(["input", []]);
		await phone.tap(byId("Berlin"));
		await later();
		expect(log).toEqual([
			"open input-press",
			"opened",
			'"Berlin" item-press',
			"close item-press",
			"closed",
		]);
		expect([isShown("popup"), typed(), phone.keyboard]).toEqual([false, "Berlin", "input"]);
	});

	it("stays open on another tap on its input", async () => {
		const { log } = await drawPhone();
		await tap("input");
		await tap("input");
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open input-press", "opened"]]);
	});

	it("opens on a tap beside its input too, which gives that the keyboard", async () => {
		const { log, phone } = await drawPhone();
		await phone.tap(byId("group"));
		await later();
		expect([log[0], phone.keyboard]).toEqual(["open input-press", "input"]);
	});

	it("opens as something is typed, and not for spaces alone", async () => {
		const { log } = await drawPhone();
		await type(" ");
		expect(isShown("popup")).toBe(false);
		await type(" b");
		await later();
		expect(log).toEqual(["open input-change", "opened"]);
		expect(items()).toEqual(["Berlin", "Bologna"]);
	});

	it("opens only for typing with `openOnInputClick` off", async () => {
		const { log } = await drawPhone({ openOnInputClick: false });
		await tap("input");
		await tap("group");
		expect(isShown("popup")).toBe(false);
		await type("b");
		expect(log[0]).toBe("open input-change");
	});

	it("closes as its text is emptied with `openOnInputClick` off, and stays open else", async () => {
		const { rerender } = await drawPhone({ openOnInputClick: false });
		await type("b");
		await userEvent.clear(byId("input"));
		await later();
		expect(isShown("popup")).toBe(false);
		await rerender({ openOnInputClick: true });
		await type("b");
		await userEvent.clear(byId("input"));
		await later();
		expect([isShown("popup"), items()]).toEqual([true, CITIES]);
	});

	it.each([false, true])(
		"opens and closes with its trigger, with the input in the popup: %s",
		async (isInside) => {
			const { log } = await drawPhone({ isInside });
			await tap("trigger");
			await later();
			expect(items()).toEqual(CITIES);
			await tap("trigger");
			await later();
			expect(isShown("popup")).toBe(false);
			expect(log).toEqual(["open trigger-press", "opened", "close trigger-press", "closed"]);
		},
	);

	it.each(["input", "trigger"])("closes with its trigger after %s opened it", async (opener) => {
		const { log } = await drawPhone();
		await tap(opener);
		await tap("trigger");
		await later();
		expect([isShown("popup"), log.at(-2)]).toEqual([false, "close trigger-press"]);
	});

	it("closes on a tap outside it, which also presses what it lands on", async () => {
		const { log } = await drawPhone();
		await tap("input");
		await tap("save");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open input-press", "opened", "save", "close outside-press", "closed"]);
	});

	it("stays open on taps on its own parts beside the items", async () => {
		const { log } = await drawPhone({ multiple: true, defaultValue: ["Athens"] });
		await tap("input");
		await later();
		log.length = 0;
		for (const part of ["group", "chips", "chip Athens", "popup", "status", "list"]) {
			await tap(part);
		}
		await later();
		expect([isShown("popup"), log]).toEqual([true, []]);
	});

	it("covers the page while it is modal, whose tap closes it", async () => {
		const { log } = await drawPhone({ modal: true, isInside: true });
		expect(isShown("portal")).toBe(false);
		await tap("trigger");
		await userEvent.tap(cover()!);
		await later();
		expect([isShown("popup"), log.at(-2)]).toEqual([false, "close outside-press"]);
	});

	it("closes on a tap on the app's backdrop", async () => {
		const { log } = await drawPhone({ hasBackdrop: true });
		await tap("trigger");
		await later();
		expect(classesOf("backdrop")).toContain("ui-open");
		await tap("backdrop");
		await later();
		expect([isShown("popup"), log.at(-2)]).toEqual([false, "close outside-press"]);
	});

	it("tells its parts that it is open, and on which side", async () => {
		await drawPhone();
		const parts = ["input", "trigger", "group"];
		expect(parts.map((part) => classesOf(part).includes("ui-popup-open"))).toEqual(
			parts.map(() => false),
		);
		await tap("input");
		for (const part of parts) {
			expect(classesOf(part)).toEqual(
				expect.arrayContaining(["ui-popup-open", "ui-pressed", "ui-popup-side-bottom"]),
			);
		}
	});
});

describe("Combobox with the app's own controls in its group", () => {
	it.each([
		{ part: "help", isHelpOff: false, told: ["help"], keyboard: null },
		{ part: "help", isHelpOff: true, told: [], keyboard: null },
		{ part: "note", isHelpOff: false, told: [], keyboard: "note" },
		{ part: "nights", isHelpOff: false, told: [], keyboard: "nights" },
	])("leaves a tap on $part to that, off: $isHelpOff", async (row) => {
		const log: string[] = [];
		await render(ComboboxGroupControls, { props: { log, isHelpOff: row.isHelpOff } });
		const phone = startPhone();
		await phone.tap(byId(row.part));
		await later();
		expect([log, phone.keyboard]).toEqual([row.told, row.keyboard]);
	});

	it.each(["country", "code", "own"])(
		"leaves a tap on the text field of %s to that",
		async (part) => {
			const log: string[] = [];
			await render(ComboboxGroupControls, { props: { log } });
			const phone = startPhone();
			// A code's field lies over its slots.
			await phone.tap(byId(part).children.at(-1) ?? byId(part));
			await later();
			expect([log, phone.moves]).toEqual([[], []]);
			expect(phone.keyboard).toBe(part === "code" ? "input" : part);
		},
	);

	it.each(["note", "country"])(
		"closes as a click gives %s the focus on a desktop",
		async (part) => {
			const log: string[] = [];
			await render(ComboboxGroupControls, { systemInfo: { platform: "macOS" }, props: { log } });
			const desktop = startDesktop();
			await desktop.click(byId("input"));
			await later();
			await desktop.click(byId(part));
			await later();
			expect(log).toEqual(["open input-press", "opened", "close focus-out", "closed"]);
			expect(desktop.focused).toBe(part);
		},
	);
});

describe("Combobox without a group around its controls", () => {
	const loose = { hasGroup: false, multiple: true, defaultValue: ["Athens", "Berlin"] };

	it("opens on a tap on its chips, and stays open on taps on its controls", async () => {
		const { log } = await drawPhone(loose);
		await tap("chips");
		await later();
		expect(log).toEqual(["open input-press", "opened"]);
		log.length = 0;
		await tap("input");
		await tap("chip Athens");
		await tap("drop Athens");
		await tap("clear");
		await later();
		expect([isShown("popup"), log]).toEqual([
			true,
			['["Berlin"] chip-remove-press', "[] clear-press"],
		]);
		await tap("trigger");
		await later();
		expect(log.slice(2)).toEqual(["close trigger-press", "closed"]);
	});

	it("leaves the phone's keyboard open on a tap on each of them", async () => {
		const { phone } = await drawPhone(loose);
		await phone.tap(byId("input"));
		for (const part of ["chip Athens", "drop Athens", "trigger", "clear"]) {
			await phone.tap(byId(part));
			expect([part, phone.keyboard]).toEqual([part, "input"]);
		}
	});

	it("leaves the open list alone on a tap on a trigger that is off, and tells once of another", async () => {
		const { log, rerender } = await drawPhone({
			hasGroup: false,
			defaultOpen: true,
			trigger: { disabled: true },
			onOpenChange: (_open, details) => details.cancel(),
		});
		await tap("trigger");
		expect(log).toEqual(["opened"]);
		await rerender({ trigger: { disabled: false } });
		await tap("trigger");
		expect(log).toEqual(["opened", "close trigger-press"]);
	});

	it("stays open on a tap on an input by itself", async () => {
		await drawPhone({ hasGroup: false });
		await tap("input");
		await tap("input");
		await later();
		expect(isShown("popup")).toBe(true);
	});
});

describe("Combobox with `open` from the app", () => {
	it("opens and closes with the prop, and tells of neither", async () => {
		const { log, rerender } = await drawPhone({ open: false });
		await rerender({ open: true });
		expect(items()).toEqual(CITIES);
		await rerender({ open: false });
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["opened", "closed"]]);
	});

	it("stays open for an app that ignores the close, and goes on filtering", async () => {
		await drawPhone({ open: true });
		await type("b");
		await tap("save");
		await type("bo");
		expect([isShown("popup"), items()]).toEqual([true, ["Bologna"]]);
	});

	it("closes by itself when it was only open at first", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		await tap("Berlin");
		await later();
		expect([isShown("popup"), log[0]]).toEqual([false, "opened"]);
	});

	it.each([
		{ how: "a tap on the input", part: "input" },
		{ how: "a tap on the trigger", part: "trigger" },
	])("stays closed when the app refuses $how", async ({ part }) => {
		await drawPhone({ onOpenChange: (_open, details) => details.cancel() });
		await tap(part);
		await later();
		expect([isShown("popup"), classesOf("trigger").includes("ui-popup-open")]).toEqual([
			false,
			false,
		]);
	});

	it("keeps the typed text and the closed list when the app refuses to open for it", async () => {
		await drawPhone({ onOpenChange: (_open, details) => details.cancel() });
		await type("be");
		expect([typed(), isShown("popup")]).toEqual(["be", false]);
	});

	it("stays open when the app refuses the close, and takes the value anyway", async () => {
		const { log } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (_open, details) => details.cancel(),
		});
		await tap("Berlin");
		await later();
		expect([isShown("popup"), selected(), typed()]).toEqual([true, ["Berlin"], "Berlin"]);
		await tap("save");
		await later();
		expect([isShown("popup"), log.at(-1)]).toEqual([true, "close outside-press"]);
	});

	it("names the element that opened and closed it, and the event", async () => {
		const told: string[] = [];
		const { api } = await drawPhone({
			onOpenChange: (open, { reason, trigger, event }) => {
				const names = Object.entries(api).find(([, element]) => element === trigger);
				told.push(`${open} ${reason} ${names?.[0]} ${(event as { type: string }).type}`);
			},
		});
		await tap("input");
		await tap("Berlin");
		await later();
		await tap("trigger");
		await tap("save");
		expect(told).toEqual([
			"true input-press input tap",
			"false item-press input tap",
			"true trigger-press input tap",
			"false outside-press input tap",
		]);
	});

	it("names an input beside the popup for a mouse press on the trigger too", async () => {
		const told: unknown[] = [];
		const { api, desktop } = await drawDesktop({
			onOpenChange: (_open, { trigger }) => void told.push(trigger === api.input),
		});
		await desktop.click(byId("trigger"));
		expect(told).toEqual([true]);
	});

	it("closes through close(), which does nothing while it is closed", async () => {
		const { log, api } = await drawPhone();
		api.root.close();
		await later();
		expect(log).toEqual([]);
		await tap("input");
		api.root.close();
		await later();
		expect([isShown("popup"), log.at(-2)]).toEqual([false, "close imperative-action"]);
	});

	it("follows `bind:open`, `bind:value` and `bind:inputValue`, which the app may set too", async () => {
		const api: OwnedComboboxApi = {};
		await render(ComboboxOwned, { props: { api } });
		const state = () => byId("state").text;
		expect(state()).toBe("closed, no value, no text");
		await tap("input");
		await type("bo");
		expect(state()).toBe('open, no value, "bo"');
		await tap("Bologna");
		await later();
		expect(state()).toBe('closed, "Bologna", "Bologna"');
		api.set!({ value: "Berlin", inputValue: "Berlin", open: true });
		await later();
		expect([typed(), selected()]).toEqual(["Berlin", ["Berlin"]]);
		api.set!({ inputValue: "an" });
		await later();
		expect([typed(), items()]).toEqual(["an", ["Ankara"]]);
	});
});

describe("Combobox opened on a desktop", () => {
	it("opens on a click on its input, which keeps the focus", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.click(byId("input"));
		await later();
		expect([log, desktop.focused, highlighted()]).toEqual([
			["open input-press", "opened"],
			"input",
			[],
		]);
	});

	it("closes as the focus goes to another field, and tells why", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.click(byId("input"));
		await later();
		await desktop.focus(byId("save"));
		await later();
		expect([isShown("popup"), desktop.focused, log.at(-2)]).toEqual([
			false,
			"save",
			"close focus-out",
		]);
	});

	it("closes as a chip takes the focus", async () => {
		const { log, desktop } = await drawDesktop({ multiple: true, defaultValue: ["Athens"] });
		await desktop.click(byId("input"));
		await later();
		await desktop.press("ArrowLeft");
		await later();
		expect([isShown("popup"), desktop.focused, log.at(-2)]).toEqual([
			false,
			"chip Athens",
			"close focus-out",
		]);
		expect(chips()).toEqual(["Athens"]);
	});
});
