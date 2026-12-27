import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import SelectBarePositioner from "./fixtures/select-bare-positioner.svelte";
import SelectOwnParts from "./fixtures/select-own-parts.svelte";

holdTimers();

const names = (...labels: string[]) => labels.map((label) => ({ value: label, label }));

describe("Select's parts", () => {
	it("say whether the select is open", async () => {
		await drawPhone({ hasBackdrop: true });
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
		expect(classesOf("icon")).not.toContain("ui-popup-open");
		await tap("trigger");
		expect(classesOf("trigger")).toEqual(expect.arrayContaining(["ui-popup-open", "ui-pressed"]));
		expect(classesOf("icon")).toContain("ui-popup-open");
		const inPopup = ["backdrop", "positioner", "popup", "arrow"];
		expect(inPopup.filter((id) => classesOf(id).includes("ui-open"))).toEqual(inPopup);
		startTransitions();
		await tapOutside();
		expect(inPopup.filter((id) => classesOf(id).includes("ui-closed"))).toEqual(inPopup);
		expect(inPopup.filter((id) => classesOf(id).includes("ui-open"))).toEqual([]);
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
	});

	it("say on the trigger whether a value is required", async () => {
		const { rerender } = await drawPhone({ required: true });
		expect(classesOf("trigger")).toContain("ui-required");
		await rerender({ required: false });
		expect(classesOf("trigger")).not.toContain("ui-required");
	});

	it("give the app's snippets their state, which follows a choice", async () => {
		await render(SelectOwnParts);
		expect(byId("trigger").text).toBe("Size: none, closed");
		await tap("trigger");
		expect(byId("trigger").text).toBe("Size: none, open");
		expect(byId("Small").text).toBe("Small");
		await tap("Small");
		expect(byId("trigger").text).toBe("Size: Small, closed");
		await tap("trigger");
		expect(byId("Small").text).toBe("Small, yours");
	});

	it("draw no backdrop behind the items that a closed select keeps for typing", async () => {
		await drawDesktop({ hasBackdrop: true });
		expect(isShown("backdrop")).toBe(false);
	});

	it("draw the app's icon in place of the arrow", async () => {
		await render(SelectOwnParts);
		expect(byId("own-icon").text).toBe("+");
		await tap("trigger");
		expect(byId("own-icon").text).toBe("-");
	});

	it("draw an arrow down without one", async () => {
		await drawPhone();
		expect(byId("icon").text).toBe("▼");
	});

	it("show the check of the selected item alone", async () => {
		const { rerender } = await drawPhone({ value: "green", defaultOpen: true });
		const checks = () => ["Red", "Green"].filter((name) => isShown(`${name}-check`));
		expect(checks()).toEqual(["Green"]);
		await rerender({ value: "red" });
		expect(checks()).toEqual(["Red"]);
	});

	it("keep a check that is kept mounted as one element, which says whether it is on", async () => {
		const { rerender } = await drawPhone({
			value: "green",
			defaultOpen: true,
			check: { keepMounted: true },
		});
		const check = byId("Red-check");
		expect(classesOf("Red-check")).not.toContain("ui-selected");
		await rerender({ value: "red" });
		await later();
		expect(byId("Red-check")).toBe(check);
		expect(classesOf("Red-check")).toContain("ui-selected");
		await rerender({ value: "green" });
		await later();
		expect(byId("Red-check")).toBe(check);
		expect(classesOf("Red-check")).not.toContain("ui-selected");
		expect(classesOf("Red-check")).not.toContain("ui-ending-style");
	});

	it("have a line between groups, across the list, which takes no focus", async () => {
		await drawPhone({
			groups: [
				{ name: "Warm", options: names("Red") },
				{ name: "Cold", options: names("Blue") },
			],
			defaultOpen: true,
		});
		const line = byId("list").children.find((child) =>
			String(child.attribute("class")).includes("separator"),
		)!;
		expect(line.attribute("class")).toContain("ui-orientation-horizontal");
		expect(line.attribute("focusable")).toBeUndefined();
		expect(line.attribute("accessibility-traits")).toBeUndefined();
	});

	it("run the app's own handlers beside the select's", async () => {
		const heard: string[] = [];
		const hears = (name: string) => () => void heard.push(name);
		await drawPhone({
			trigger: { onlayoutchange: hears("trigger") },
			positioner: { onlayoutchange: hears("positioner") },
			popup: { ontransitionend: hears("popup") },
			list: { onlayoutchange: hears("list"), onscroll: hears("scroll") },
		});
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("trigger"), { left: 20, top: 100, width: 160, height: 48 });
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 160, height: 200 });
		await fireEvent.layout(byId("list"), { left: 0, top: 0, width: 160, height: 200 });
		await fireEvent(byId("list"), "scroll");
		startTransitions();
		await goBack();
		await fireEvent(byId("popup"), "transitionend");
		expect(heard).toEqual(["trigger", "positioner", "list", "scroll", "popup"]);
		expect(isShown("popup")).toBe(false);
	});

	it("tell the app as the focus comes to the trigger and an item, and as it leaves them", async () => {
		const heard: string[] = [];
		const hears = (name: string) => ({
			onfocus: () => void heard.push(`${name} focus`),
			onblur: () => void heard.push(`${name} blur`),
		});
		const { desktop } = await drawDesktop({ trigger: hears("trigger"), item: hears("item") });
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect(heard).toEqual([
			"trigger focus",
			"trigger blur",
			"item focus",
			"item blur",
			"item focus",
		]);
	});

	it("give the trigger the root's id, unless it has its own", async () => {
		const { rerender } = await drawPhone({ id: "color" });
		expect(byId("trigger").attribute("id")).toBe("color");
		await rerender({ trigger: { id: "own" } });
		expect(byId("trigger").attribute("id")).toBe("own");
	});

	it("choose from items right in the positioner, without a portal and a popup", async () => {
		await render(SelectBarePositioner);
		await tap("trigger");
		await tap("Medium");
		await later();
		expect(byId("trigger").text).toBe("Medium");
		expect(isShown("Medium")).toBe(false);
	});
});

describe("Select on the page's first frame", () => {
	it("is there closed with its value, and opens once the app runs", async () => {
		const frames: string[] = [];
		await drawPhone({
			defaultValue: "green",
			trigger: {
				// Runs as the app's code starts, before it has changed the first frame.
				[createAttachmentKey()]: () => {
					queueMicrotask(() => frames.push(`${byId("value").text} ${isShown("popup")}`));
				},
			},
		});
		expect(frames).toEqual(["Green false"]);
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
	});
});
