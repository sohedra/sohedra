import { render } from "@sohedra/svelte-lynx/testing";
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	chips,
	classesOf,
	type ComboboxPageProps,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxButtonChips from "./fixtures/combobox-button-chips.svelte";
import ComboboxChipAmounts from "./fixtures/combobox-chip-amounts.svelte";
import ComboboxInMenu from "./fixtures/combobox-in-menu.svelte";

holdTimers();

const THREE = ["Ankara", "Berlin", "Bologna"];
const prevent = (event: unknown) =>
	(event as { preventSohedraHandler(): void }).preventSohedraHandler();
const several = { multiple: true, defaultValue: THREE };

describe("Combobox's chips under a finger", () => {
	it("go with their buttons, which open nothing", async () => {
		// A phone draws what a tap changed before the elements around hear it.
		const { log } = await drawPhone({ ...several, chip: { ontap: () => flushSync() } });
		await tap("drop Berlin");
		await later();
		expect(chips()).toEqual(["Ankara", "Bologna"]);
		expect(log).toEqual(['["Ankara","Bologna"] chip-remove-press']);
	});

	it("open the list with a tap beside those, which stays open as chips go", async () => {
		const { log } = await drawPhone(several);
		await tap("chip Berlin");
		await later();
		expect(log).toEqual(["open input-press", "opened"]);
		await tap("drop Berlin");
		await later();
		expect([isShown("popup"), chips()]).toEqual([true, ["Ankara", "Bologna"]]);
	});

	it("ask once to open for one tap, also when the app says no", async () => {
		const { log } = await drawPhone({ ...several, onOpenChange: (_, details) => details.cancel() });
		await tap("chip Berlin");
		await later();
		expect(log).toEqual(["open input-press"]);
	});

	it("open nothing with `openOnInputClick` off, and give the input the keyboard", async () => {
		const { log, phone } = await drawPhone({ ...several, openOnInputClick: false });
		await phone.tap(byId("chips"));
		await later();
		expect([log, phone.keyboard]).toEqual([[], "input"]);
	});

	it("come in the order the items were taken", async () => {
		await drawPhone({ multiple: true, defaultOpen: true });
		for (const city of ["Bologna", "Ankara"]) {
			await tap(city);
		}
		expect(chips()).toEqual(["Bologna", "Ankara"]);
	});

	it("open a popup with the input in it on a tap beside their buttons", async () => {
		const { log } = await drawPhone({ ...several, isInside: true });
		await tap("chip Berlin");
		await later();
		expect([log, isShown("popup")]).toEqual([["open input-press", "opened"], true]);
	});

	it("stay when the app refuses the change", async () => {
		await drawPhone({ ...several, onValueChange: (_value, details) => details.cancel() });
		await tap("drop Berlin");
		expect(chips()).toEqual(THREE);
	});

	it("stay once the app's `ontap` on the button stops it", async () => {
		await drawPhone({ ...several, chipRemove: { ontap: prevent } });
		await tap("drop Berlin");
		expect(chips()).toEqual(THREE);
	});

	it("keep a tap that the app's `ontap` on one of them stops from the list", async () => {
		const { log, phone } = await drawPhone({ ...several, chip: { ontap: prevent } });
		await phone.tap(byId("chip Berlin"));
		await later();
		expect([log, phone.moves]).toEqual([[], []]);
		await phone.tap(byId("chips"));
		await later();
		expect([log, phone.keyboard]).toEqual([["open input-press", "opened"], "input"]);
	});

	it("keep a tap on one of them that the app stops on Combobox.Chips", async () => {
		const stopped = await drawPhone({ ...several, chips: { ontap: prevent } });
		await stopped.phone.tap(byId("chip Berlin"));
		await later();
		expect([stopped.log, stopped.phone.moves]).toEqual([[], []]);
	});

	it("keep a tap on one of them that the app catches there with `oncatchtap`", async () => {
		const pressed = vi.fn();
		const { log, phone } = await drawPhone({ ...several, chip: { oncatchtap: pressed } });
		await phone.tap(byId("chip Berlin"));
		await later();
		expect(pressed).toHaveBeenCalledOnce();
		expect([log, phone.moves]).toEqual([[], []]);
	});

	it("leave a tap on a chip that is a button of the app to that", async () => {
		const log: string[] = [];
		await render(ComboboxButtonChips, { props: { log } });
		await tap("chip Berlin");
		await later();
		expect(log).toEqual(["Berlin"]);
	});

	it("don't hear a tap that removed one of them, unless the app lets it on", async () => {
		const heard: string[] = [];
		const hear = (part: string) => ({
			ontap() {
				heard.push(part);
				// A phone draws what a tap changed before the elements around hear it.
				flushSync();
			},
		});
		const parts = { chip: hear("chip"), chips: hear("chips"), group: hear("group") };
		const { log, rerender } = await drawPhone({ ...several, openOnInputClick: false, ...parts });
		await tap("drop Berlin");
		await later();
		expect([chips(), heard]).toEqual([["Ankara", "Bologna"], []]);
		await tap("chip Ankara");
		expect(heard.splice(0)).toEqual(["chip", "chips", "group"]);
		await rerender({
			openOnInputClick: true,
			onValueChange: (_value, details) => details.allowPropagation(),
		});
		await tap("drop Ankara");
		await later();
		expect([chips(), heard]).toEqual([["Bologna"], ["chip", "chips", "group"]]);
		expect(log.filter((entry) => entry.startsWith("open"))).toEqual([]);
	});

	it.each([{ disabled: true }, { readOnly: true }, { chipRemove: { disabled: true } }])(
		"stay with %o",
		async (props) => {
			const { log } = await drawPhone({ ...several, ...props });
			await tap("drop Berlin");
			expect([chips(), log]).toEqual([THREE, []]);
		},
	);

	it("say whether they are off or read-only", async () => {
		const { rerender } = await drawPhone({ ...several, disabled: true });
		expect(classesOf("chip Berlin")).toContain("ui-disabled");
		expect(classesOf("drop Berlin")).toContain("ui-disabled");
		await rerender({ disabled: false, readOnly: true });
		expect(classesOf("chip Berlin")).toContain("ui-readonly");
	});
});

/** The combobox on a desktop, with the focus on the chip of `city`. */
async function drawOn(city: string, props: ComboboxPageProps = {}) {
	const page = await drawDesktop({ ...several, ...props });
	await page.desktop.focus(byId(`chip ${city}`));
	return page;
}

describe("Combobox's chips under a desktop's keys", () => {
	it("are reached from the empty input with an arrow, and left the other way", async () => {
		const { desktop } = await drawDesktop(several);
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("chip Bologna");
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("chip Berlin");
		await desktop.press("ArrowRight");
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("input");
		expect(chips()).toEqual(THREE);
	});

	it("go around to the input from the first one", async () => {
		const { desktop } = await drawOn("Ankara");
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("input");
	});

	it("lie the other way right to left", async () => {
		const { desktop } = await drawDesktop({ ...several, direction: "rtl" });
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("input");
		await desktop.press("ArrowRight");
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("chip Berlin");
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("chip Bologna");
	});

	it("aren't reached while the input has a text, whose caret the arrow moves", async () => {
		const { desktop } = await drawDesktop(several);
		await type("be");
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("input");
	});

	it.each([
		{ city: "Ankara", next: "chip Berlin" },
		{ city: "Berlin", next: "chip Bologna" },
		{ city: "Bologna", next: "chip Berlin" },
	])("go with Backspace and Delete, which leads from $city to $next", async ({ city, next }) => {
		for (const key of ["Backspace", "Delete"]) {
			const { log, desktop, unmount } = await drawOn(city);
			await desktop.press(key);
			expect(chips()).toEqual(THREE.filter((each) => each !== city));
			expect([desktop.focused, log.length]).toEqual([next, 1]);
			expect(log[0]).toContain(" none");
			unmount();
		}
	});

	it("lead to the input once the last one is gone", async () => {
		const { desktop } = await drawOn("Berlin", { defaultValue: ["Berlin"] });
		await desktop.press("Backspace");
		expect([chips(), desktop.focused]).toEqual([[], "input"]);
	});

	it.each(["ArrowDown", "ArrowUp"])("open the list with %s, from the input", async (key) => {
		const { log, desktop } = await drawOn("Berlin");
		await desktop.press(key);
		await later();
		expect([log, desktop.focused]).toEqual([["open list-navigation", "opened"], "input"]);
	});

	it.each(["ArrowDown", "ArrowUp"])(
		"open the list with %s, and focus an input that only comes with it",
		async (key) => {
			for (const props of [{ isInside: true }, { hasInput: "open" }] as const) {
				const { desktop, unmount } = await drawOn("Berlin", props);
				await desktop.press(key);
				await later();
				expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
				unmount();
			}
		},
	);

	it("send a letter on to the input, where it is typed and filters", async () => {
		const { log, desktop } = await drawOn("Berlin");
		await desktop.press("t");
		await later();
		expect([desktop.focused, typed(), log[0]]).toEqual(["input", "t", "open input-change"]);
		expect(isShown("Athens")).toBe(true);
		expect(isShown("Berlin")).toBe(false);
	});

	it.each(["Enter", " "])(
		"send the focus to the input with %j, which types nothing",
		async (key) => {
			const { log, desktop } = await drawOn("Berlin");
			await desktop.press(key);
			await later();
			expect([desktop.focused, typed(), chips(), log]).toEqual(["input", "", THREE, []]);
		},
	);

	it("leave the focus for a key that does nothing there", async () => {
		const { log, desktop } = await drawOn("Berlin");
		for (const key of ["Home", "Escape", "Shift"]) {
			await desktop.press(key);
		}
		await desktop.press("c", { ctrlKey: true });
		expect([desktop.focused, log]).toEqual(["chip Berlin", []]);
	});

	it.each([{ readOnly: true }, { disabled: true }])("do nothing with %o", async (props) => {
		const { log, desktop, rerender } = await drawOn("Berlin");
		await rerender(props);
		for (const key of ["Backspace", "ArrowLeft", "t"]) {
			await desktop.press(key);
		}
		expect([desktop.focused, chips(), log]).toEqual(["chip Berlin", THREE, []]);
	});

	it("type nothing in an input that is off", async () => {
		const { log, desktop } = await drawOn("Berlin", { input: { disabled: true } });
		await desktop.press("t");
		await later();
		expect([typed(), log]).toEqual(["", []]);
	});

	it("leave the keys that a field in a chip uses to that", async () => {
		await render(ComboboxChipAmounts, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.focus(byId("nights in Berlin"));
		for (const key of ["ArrowLeft", "7"]) {
			await desktop.press(key);
			await later();
			expect([key, desktop.focused, typed()]).toEqual([key, "nights in Berlin", ""]);
		}
	});

	it("go from the end with Backspace in the empty input, but not from a text", async () => {
		const { log, desktop } = await drawDesktop(several);
		await desktop.press("Backspace");
		expect([chips(), log]).toEqual([["Ankara", "Berlin"], ['["Ankara","Berlin"] none']]);
		await type("x");
		await desktop.press("Backspace");
		expect(chips()).toEqual(["Ankara", "Berlin"]);
	});

	it("take their keys for themselves in a menu's popup, whose items they leave alone", async () => {
		const log: string[] = [];
		await render(ComboboxInMenu, {
			systemInfo: { platform: "macOS" },
			props: { log, hasChips: true },
		});
		const desktop = startDesktop();
		await later();
		for (const key of ["ArrowDown", "s", "Backspace"]) {
			await desktop.focus(byId("chip Berlin"));
			await desktop.press(key);
			await later();
			const inMenu = highlighted().filter((name) => name === "Share" || name === "Send");
			expect([key, inMenu]).toEqual([key, []]);
			expect(desktop.focused).toMatch(/^(input|chip Ankara)$/);
		}
	});
});

describe("A mouse click on Combobox.ChipRemove", () => {
	it("removes the chip and gives the input the focus, wherever that was", async () => {
		const { desktop } = await drawDesktop(several);
		await desktop.focus(byId("save"));
		await desktop.click(byId("drop Berlin"));
		await later();
		expect([chips(), desktop.focused]).toEqual([["Ankara", "Bologna"], "input"]);
	});

	it("gives the trigger the focus while the input is in the closed popup", async () => {
		const { desktop } = await drawDesktop({ ...several, isInside: true });
		await desktop.focus(byId("save"));
		await desktop.click(byId("drop Berlin"));
		await later();
		expect([chips(), desktop.focused]).toEqual([["Ankara", "Bologna"], "trigger"]);
	});

	it("removes the chip with a key on it too, once", async () => {
		const onValueChange = vi.fn();
		const { desktop } = await drawDesktop({ ...several, onValueChange });
		await desktop.focus(byId("drop Berlin"));
		await desktop.press("Enter");
		await later();
		expect([chips(), desktop.focused]).toEqual([["Ankara", "Bologna"], "input"]);
		expect(onValueChange).toHaveBeenCalledTimes(1);
	});

	it("keeps the key that pressed it from the chip's own handler, unless the app lets it on", async () => {
		const onkeydown = vi.fn();
		const { desktop, rerender } = await drawDesktop({ ...several, chip: { onkeydown } });
		await desktop.focus(byId("drop Berlin"));
		await desktop.press("Enter");
		expect(onkeydown).not.toHaveBeenCalled();
		await rerender({ onValueChange: (_value, details) => details.allowPropagation() });
		await desktop.focus(byId("drop Ankara"));
		await desktop.press("Enter");
		expect([chips(), onkeydown.mock.calls.length]).toEqual([["Bologna"], 1]);
	});

	it("tells that a key took the highlight along with the chip, or a click", async () => {
		for (const how of ["keyboard", "none"]) {
			const told: unknown[] = [];
			const { desktop, unmount } = await drawDesktop({
				...several,
				modal: true,
				onItemHighlighted: (city, { reason }) => void told.push([city, reason]),
			});
			await desktop.press("ArrowDown");
			await later();
			await desktop.focus(byId("drop Ankara"));
			told.length = 0;
			await (how === "keyboard" ? desktop.press("Enter") : tap("drop Ankara"));
			expect(told).toEqual([[undefined, how]]);
			unmount();
		}
	});

	it("takes the focus but removes nothing while the combobox is read-only", async () => {
		const { desktop } = await drawDesktop({ ...several, readOnly: true });
		await desktop.focus(byId("drop Berlin"));
		await desktop.press("Enter");
		expect([desktop.focused, chips()]).toEqual(["drop Berlin", THREE]);
	});

	it("takes the highlight from the item of its value, and leaves another's", async () => {
		const { desktop } = await drawDesktop(several);
		await desktop.click(byId("input"));
		await later();
		await desktop.hover(byId("Berlin"));
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Bologna"]);
		await tap("drop Berlin");
		expect(highlighted()).toEqual(["Bologna"]);
		await tap("drop Bologna");
		expect(highlighted()).toEqual([]);
	});
});
