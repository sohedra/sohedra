import { fireEvent, hostApp, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, isShown, tap } from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import PopoverDetached, { type DetachedPopoverApi } from "./fixtures/popover-detached.svelte";

holdTimers();

async function draw(
	props: Partial<ComponentProps<typeof PopoverDetached>> = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const api: DetachedPopoverApi = {};
	const page = await render(PopoverDetached, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<DetachedPopoverApi>, ...page };
}
const card = () => byId("card").text;
const openTriggers = () => ["Ada", "Grace"].filter((id) => classesOf(id).includes("ui-popup-open"));

describe("Triggers away from their popover", () => {
	it("open it with their own payload, and only the one used looks open", async () => {
		await draw();
		await tap("Grace");
		expect([card(), openTriggers()]).toEqual(["Grace's card", ["Grace"]]);
		await tap("done");
		await later();
		await tap("Ada");
		expect([card(), openTriggers()]).toEqual(["Ada's card", ["Ada"]]);
	});

	it("move the open popover from one to the other, and close it with a second tap", async () => {
		const { log } = await draw();
		await tap("Ada");
		await tap("Grace");
		await later();
		expect([isShown("popup"), card(), openTriggers()]).toEqual([true, "Grace's card", ["Grace"]]);
		await tap("Grace");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open Ada", "open Grace", "close trigger-press Grace"]);
	});

	it("get the focus back, each for its own opening", async () => {
		await draw({}, "macOS");
		const desktop = startDesktop();
		for (const id of ["Ada", "Grace"]) {
			await desktop.focus(byId(id));
			await desktop.press("Enter");
			await later();
			expect(desktop.focused).toBe("done");
			await desktop.press("Escape");
			await later();
			expect(desktop.focused).toBe(id);
		}
	});

	it("give the focus to the last one, not to the one the popover came from", async () => {
		await draw({}, "macOS");
		const desktop = startDesktop();
		await desktop.click(byId("Ada"));
		await later();
		await desktop.click(byId("Grace"));
		await later();
		// A click on a view leaves the focus nowhere, and the page hears the keys.
		await fireEvent(byId("page").parent!, "keydown", { key: "Escape" });
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "Grace"]);
	});

	it("do nothing while there is no popover, and open it once it comes", async () => {
		const { api, rerender } = await draw({ hasPopover: false });
		await tap("Ada");
		api.handle.open("Ada");
		expect([isShown("popup"), api.handle.isOpen]).toEqual([false, false]);
		await rerender({ hasPopover: true });
		await later();
		expect(isShown("popup")).toBe(false);
		await tap("Ada");
		expect([card(), api.handle.isOpen]).toEqual(["Ada's card", true]);
	});

	it("open nothing while they are off themselves", async () => {
		await draw({ isGraceOff: true });
		await tap("Grace");
		expect(isShown("popup")).toBe(false);
		await tap("Ada");
		expect(isShown("popup")).toBe(true);
	});

	it("leave the popover open when the one it is at goes", async () => {
		const { rerender } = await draw();
		await tap("Grace");
		await rerender({ people: ["Ada"] });
		await later();
		expect(isShown("popup")).toBe(true);
	});
});

describe("A popover that moves to another trigger", () => {
	const BOXES = { Ada: 24, Grace: 224 };
	const POPUP = { left: 0, top: 0, width: 100, height: 40 };

	/** Opens Ada's card on a page where Grace is to the right of her. */
	async function drawPlaced(contents: string[] = []) {
		const drawn = await draw({ contents });
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		for (const [id, left] of Object.entries(BOXES)) {
			await fireEvent.layout(byId(id), { left, top: 60, width: 100, height: 40 });
		}
		await tap("Ada");
		await fireEvent.layout(byId("positioner"), POPUP);
		return drawn;
	}

	it("goes there, makes its content anew and tells its styles which way it went", async () => {
		const contents: string[] = [];
		await drawPlaced(contents);
		expect([byId("positioner").style("left"), contents]).toEqual(["24px", ["Ada's card"]]);
		expect(classesOf("viewport").join()).not.toContain("ui-activation-direction");
		await tap("Grace");
		await later();
		expect(byId("positioner").style("left")).toBe("224px");
		expect(classesOf("viewport")).toContain("ui-activation-direction-right");
		await tap("Ada");
		await later();
		expect(classesOf("viewport")).toContain("ui-activation-direction-left");
		expect(contents).toEqual(["Ada's card", "Grace's card", "Ada's card"]);
	});

	it("skips its styles' transitions once it is there, not before", async () => {
		await drawPlaced();
		await later();
		// Lynx has no box to tell of yet.
		hostApp.answer("boundingClientRect", () => {
			throw new Error("not laid out");
		});
		await tap("Grace");
		await later();
		expect(classesOf("popup")).not.toContain("ui-instant-trigger-change");
		hostApp.answer("boundingClientRect", () => POPUP);
		await fireEvent.layout(byId("Grace"), { left: 224, top: 70, width: 100, height: 40 });
		await later();
		await vi.waitFor(() => expect(classesOf("popup")).toContain("ui-instant-trigger-change"));
	});

	it("follows the trigger it is at then, and no longer the one before", async () => {
		await drawPlaced();
		await tap("Grace");
		await later();
		await fireEvent.layout(byId("Ada"), { left: 24, top: 400, width: 100, height: 40 });
		await later();
		expect(byId("positioner").style("top")).toBe("100px");
		await fireEvent.layout(byId("Grace"), { left: 224, top: 200, width: 100, height: 40 });
		await later();
		expect(byId("positioner").style("top")).toBe("240px");
	});
});

describe("A popover's handle", () => {
	it("opens the popover at a trigger, says so, and closes it", async () => {
		const { log, api } = await draw();
		await tap("other");
		expect([card(), openTriggers(), api.handle.isOpen]).toEqual(["Grace's card", ["Grace"], true]);
		api.handle.close();
		await later();
		expect([isShown("popup"), api.handle.isOpen]).toEqual([false, false]);
		expect(log).toEqual(["open Grace", "close imperative-action Grace"]);
	});

	it("closes with the popover that the app takes away", async () => {
		const { api, rerender } = await draw();
		await tap("Ada");
		await rerender({ hasPopover: false });
		await later();
		expect([isShown("popup"), api.handle.isOpen, openTriggers()]).toEqual([false, false, []]);
	});
});

describe("Popover with the app's `triggerId`", () => {
	it("belongs to that trigger, and moves to another one with it", async () => {
		const { rerender } = await draw({ open: true, triggerId: "Ada" });
		expect([card(), openTriggers()]).toEqual(["Ada's card", ["Ada"]]);
		await rerender({ triggerId: "Grace" });
		await later();
		expect([card(), openTriggers()]).toEqual(["Grace's card", ["Grace"]]);
	});

	it("starts open at the trigger of `defaultTriggerId`", async () => {
		await draw({ defaultOpen: true, defaultTriggerId: "Grace" });
		expect([card(), openTriggers()]).toEqual(["Grace's card", ["Grace"]]);
	});
});
