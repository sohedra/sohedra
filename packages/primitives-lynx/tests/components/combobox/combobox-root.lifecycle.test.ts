import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { ComboboxRootOpenChangeEventDetails } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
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
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";

holdTimers();

/** Has the app keep the popup as it closes, to animate it by itself. */
const keepsPopup = (open: boolean, details: ComboboxRootOpenChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};
const finishes = (log: readonly string[]) => log.filter((entry) => entry === "closed").length;

describe("Combobox's opening and closing", () => {
	it("tells that it is open and closed once its transitions have ended", async () => {
		const { log } = await drawPhone();
		startTransitions();
		await tap("input");
		await later();
		expect(log).toEqual(["open input-press"]);
		await fireEvent(byId("popup"), "transitionend");
		await tap("save");
		await later();
		expect(classesOf("popup")).toContain("ui-ending-style");
		expect(finishes(log)).toBe(0);
		await fireEvent(byId("popup"), "transitionend");
		expect([isShown("popup"), finishes(log)]).toEqual([false, 1]);
	});

	it("keeps the list as it was searched while it goes, though the text changes", async () => {
		await drawPhone();
		await type("bo");
		startTransitions();
		await tap("Bologna");
		expect([typed(), items()]).toEqual(["Bologna", ["Bologna"]]);
		await fireEvent(byId("popup"), "transitionend");
		await later();
		await tap("input");
		expect([items(), selected()]).toEqual([CITIES, ["Bologna"]]);
	});

	it("keeps the search in the popup until that is gone", async () => {
		await drawPhone({ isInside: true, multiple: true });
		await tap("trigger");
		await type("bo");
		startTransitions();
		await tap("save");
		await later();
		expect([typed(), items()]).toEqual(["bo", ["Bologna"]]);
		await fireEvent(byId("popup"), "transitionend");
		await later();
		await tap("trigger");
		expect([typed(), items()]).toEqual(["", CITIES]);
	});

	it("goes on with what was typed when it opens anew while it goes", async () => {
		await drawPhone();
		await type("bo");
		startTransitions();
		await tap("trigger");
		await later();
		expect(classesOf("popup")).toContain("ui-closed");
		await tap("trigger");
		await later();
		expect([typed(), items(), classesOf("popup").includes("ui-open")]).toEqual([
			"bo",
			["Bologna"],
			true,
		]);
	});

	it("takes no second item on its way out", async () => {
		const onItemTap = vi.fn();
		await drawPhone({ onItemTap });
		await tap("input");
		startTransitions();
		await tap("Berlin");
		await expect(tap("Athens")).rejects.toThrow("takes no touches");
		expect(onItemTap).toHaveBeenCalledTimes(1);
	});

	it("answers no key on its way out but to open again", async () => {
		const { log, desktop } = await drawDesktop({ defaultValue: "Berlin" });
		await desktop.press("ArrowDown");
		await later();
		startTransitions();
		await desktop.press("Escape");
		await later();
		log.length = 0;
		await desktop.press("Enter");
		await desktop.press("Escape");
		expect([log, typed()]).toEqual([[], "Berlin"]);
		await desktop.press("ArrowDown");
		expect(log).toEqual(["open list-navigation"]);
	});

	it("leaves no timer behind when it goes with work to do", async () => {
		const { log, desktop, unmount } = await drawDesktop({ defaultValue: "Berlin" });
		await desktop.press("ArrowDown");
		await desktop.type("b");
		const before = [...log];
		unmount();
		expect(vi.getTimerCount()).toBe(0);
		expect(log).toEqual(before);
	});
});

describe("Combobox's popup that the app keeps", () => {
	it("stays until unmount(), which finishes the close once", async () => {
		const { log, api } = await drawPhone({ onOpenChange: keepsPopup });
		await tap("input");
		await tap("Berlin");
		await later(6000);
		expect([classesOf("popup").includes("ui-closed"), finishes(log)]).toEqual([true, 0]);
		api.root.unmount();
		api.root.unmount();
		await later();
		expect([isShown("popup"), finishes(log)]).toEqual([false, 1]);
	});

	it("isn't gone by unmount() while it is open", async () => {
		const { api } = await drawPhone();
		await tap("input");
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it("is there all the time, hidden, with `keepMounted`", async () => {
		await drawPhone({ portal: { keepMounted: true }, isInside: true });
		const { parent } = byId("portal");
		expect([parent?.attribute("visible"), items()]).toEqual([false, []]);
		await tap("trigger");
		expect([parent?.attribute("visible"), items()]).toEqual([true, CITIES]);
		await type("bo");
		await tap("Bologna");
		await later();
		expect([items(), byId("value").text]).toEqual([[], "Bologna"]);
		await tap("trigger");
		expect([typed(), items(), highlighted()]).toEqual(["", CITIES, ["Bologna"]]);
	});
});

describe("Combobox's parts that come and go", () => {
	it("opens for its trigger without an input", async () => {
		const onInputValueChange = vi.fn();
		await drawPhone({
			isInside: true,
			hasInput: false,
			defaultValue: "Athens",
			onInputValueChange,
		});
		await tap("trigger");
		await tap("Berlin");
		await later();
		expect([byId("value").text, isShown("popup")]).toEqual(["Berlin", false]);
		expect(onInputValueChange).not.toHaveBeenCalled();
	});

	it("goes on with an input that the app takes away and brings back", async () => {
		const { rerender } = await drawPhone({ defaultValue: "Berlin" });
		await rerender({ hasInput: false });
		await rerender({ hasInput: true });
		expect(typed()).toBe("Berlin");
		await tap("input");
		await tap("Athens");
		await later();
		expect(typed()).toBe("Athens");
	});

	it("goes on with an input that the app moves into the popup", async () => {
		const { rerender } = await drawPhone();
		await rerender({ isInside: true });
		await tap("trigger");
		await type("bo");
		await tap("Bologna");
		await later();
		expect([byId("value").text, isShown("popup")]).toEqual(["Bologna", false]);
	});

	it("opens with its trigger once the app has taken the input away, by mouse and by key", async () => {
		const { desktop, rerender } = await drawDesktop();
		await rerender({ hasInput: false });
		await desktop.click(byId("trigger"));
		await later();
		expect(items()).toEqual(CITIES);
		await desktop.click(byId("trigger"));
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		expect(items()).toEqual(CITIES);
	});

	it("goes on without the trigger that the app takes away while it is open", async () => {
		const { rerender } = await drawPhone();
		await tap("trigger");
		await rerender({ hasTrigger: false });
		await tap("Berlin");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["Berlin", false]);
	});
});
