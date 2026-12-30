import { fireEvent, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { later } from "../../kit/kit-time.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	holdClock,
	settled,
	tap,
	toasts,
} from "../../kit/kit-toast.js";

holdClock();

/** `ms` later, and once a toast that closed then is gone. */
async function after(ms: number): Promise<void> {
	await later(ms);
	await later(100);
}
const isExpanded = (id = "viewport") => classesOf(id).includes("ui-expanded");

describe("A toast's time", () => {
	it("is 5 seconds, which start with it", async () => {
		const { add } = await drawPhone();
		await add("one");
		await later(3000);
		await add("two");
		await after(1900);
		expect(toasts()).toEqual(["two"]);
		await after(3000);
		expect(toasts()).toEqual([]);
	});

	it("is the provider's `timeout`, or its own, and none for 0", async () => {
		const { add, rerender } = await drawPhone({ timeout: 1000 });
		await add("usual");
		await add("long", { timeout: 2000 });
		await add("forever", { timeout: 0 });
		await after(1000);
		expect(toasts()).toEqual(["forever", "long"]);
		await after(1000);
		expect(toasts()).toEqual(["forever"]);
		await rerender({ timeout: 0 });
		await add("also");
		await after(60_000);
		expect(toasts()).toEqual(["also", "forever"]);
	});

	it("starts again as the app adds the toast again, or gives it a time", async () => {
		const { manager, add } = await drawPhone();
		await add("one");
		await later(4000);
		await add("one", { title: "Again" });
		await later(4000);
		expect(toasts()).toEqual(["one"]);
		manager.update("one", { timeout: 5000 });
		await after(4500);
		expect(toasts()).toEqual(["one"]);
		await after(500);
		expect(toasts()).toEqual([]);
	});

	it("goes on for an update that says nothing of it", async () => {
		const { manager, add } = await drawPhone();
		await add("one");
		await later(4000);
		manager.update("one", { title: "Changed" });
		await after(1000);
		expect(toasts()).toEqual([]);
	});

	it("ends with the page", async () => {
		const closed: string[] = [];
		const { add, rerender } = await drawPhone();
		await add("one", { onClose: () => void closed.push("one") });
		await rerender({ hasProvider: false });
		await later(10_000);
		expect(closed).toEqual([]);
	});
});

describe("Toasts that a finger holds", () => {
	it("wait and expand, until one goes down elsewhere, and then have the time they had left", async () => {
		const { add } = await drawPhone();
		await add("one");
		await later(3000);
		await userEvent.tap(byId("one"));
		expect([isExpanded(), isExpanded("one"), isExpanded("one content")]).toEqual([
			true,
			true,
			true,
		]);
		await after(60_000);
		expect(toasts()).toEqual(["one"]);
		await tap("send");
		expect(isExpanded()).toBe(false);
		await after(1700);
		expect(toasts()).toEqual(["one"]);
		await after(300);
		expect(toasts()).toEqual([]);
	});

	it("hold those that come meanwhile", async () => {
		const { add } = await drawPhone();
		await add("one");
		await userEvent.tap(byId("one"));
		await add("two");
		await after(60_000);
		expect(toasts()).toEqual(["two", "one"]);
		await tap("send");
		await after(5000);
		expect(toasts()).toEqual([]);
	});

	it("leave the next one its time, once they are all gone", async () => {
		const { add } = await drawPhone();
		await add("one");
		await tap("one close");
		await later();
		await add("two");
		expect(isExpanded()).toBe(false);
		await after(5000);
		expect(toasts()).toEqual([]);
	});
});

describe("Toasts under a desktop's mouse", () => {
	it("wait and expand while it is on them", async () => {
		const { add, desktop } = await drawDesktop();
		await add("one");
		await later(3000);
		await desktop.hover(byId("one title"));
		expect(isExpanded()).toBe(true);
		await after(60_000);
		expect(toasts()).toEqual(["one"]);
		await desktop.hover(byId("send"));
		expect(isExpanded()).toBe(false);
		await after(1700);
		expect(toasts()).toEqual(["one"]);
		await after(300);
		expect(toasts()).toEqual([]);
	});

	it("stay expanded as it goes from one to another", async () => {
		const { add, desktop } = await drawDesktop();
		await add("one");
		await add("two");
		await desktop.hover(byId("one"));
		await desktop.hover(byId("two"));
		expect(isExpanded()).toBe(true);
	});

	it("wait for a held button, wherever the mouse goes with it", async () => {
		const { add, desktop } = await drawDesktop({ cards: { root: { swipeDirection: "up" } } });
		await add("one");
		await desktop.hold(byId("one"), { x: 100, y: 700 });
		await desktop.drag(byId("send"), { x: 300, y: 700 });
		await after(60_000);
		expect([toasts(), isExpanded()]).toEqual([["one"], true]);
		await desktop.release(byId("send"));
		expect(isExpanded()).toBe(false);
		await after(5000);
		expect(toasts()).toEqual([]);
	});

	it("go on after a click closed one of them and the mouse is off them", async () => {
		const { add, desktop } = await drawDesktop();
		await add("one");
		await add("two");
		await desktop.click(byId("two close"));
		await settled();
		await later();
		expect([toasts(), isExpanded()]).toEqual([["one"], true]);
		await desktop.hover(byId("send"));
		await fireEvent(byId("viewport"), "mouseleave");
		expect(isExpanded()).toBe(false);
		await after(5000);
		expect(toasts()).toEqual([]);
	});

	it("stay expanded until one that the mouse left has animated out", async () => {
		const { add, desktop } = await drawDesktop();
		await add("one");
		await add("two");
		await desktop.hover(byId("two close"));
		startTransitions();
		await desktop.click(byId("two close"));
		await desktop.hover(byId("send"));
		expect(isExpanded()).toBe(true);
		await fireEvent(byId("two"), "transitionend");
		await later(100);
		expect([toasts(), isExpanded()]).toEqual([["one"], false]);
	});

	it("wait for a finger on a desktop's screen, though the mouse is off them", async () => {
		const { add, desktop } = await drawDesktop();
		await add("one");
		await desktop.hover(byId("one"));
		await fireEvent(byId("one"), "touchstart");
		await desktop.hover(null);
		expect(isExpanded()).toBe(true);
		await fireEvent(byId("one"), "touchend");
		expect(isExpanded()).toBe(false);
	});

	it("aren't held by a click elsewhere on the page", async () => {
		const { add, desktop } = await drawDesktop();
		await add("one");
		await desktop.click(byId("send"));
		await after(5000);
		expect(toasts()).toEqual([]);
	});
});
