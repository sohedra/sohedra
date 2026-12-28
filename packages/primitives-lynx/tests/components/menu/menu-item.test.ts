import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	isShown,
	type MenuPageProps,
	tap,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Menu.Item", () => {
	it("calls the app's handler, then closes the menu", async () => {
		const seen: boolean[] = [];
		const { log } = await drawPhone({
			defaultOpen: true,
			parts: { onItemTap: () => void seen.push(isShown("popup")) },
		});
		await tap("Open");
		await later();
		expect(seen).toEqual([true]);
		expect(log).toEqual(["opened", "Open", "close item-press", "closed"]);
	});

	it("leaves the menu open with `closeOnClick` off", async () => {
		const { log } = await drawPhone({
			defaultOpen: true,
			parts: { item: { closeOnClick: false } },
		});
		await tap("Open");
		await tap("Open");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["opened", "Open", "Open"]);
	});

	it("leaves the menu open once the app's handler stops the press", async () => {
		const { log } = await drawPhone({
			defaultOpen: true,
			parts: { onItemTap: (_name, event) => event.preventSohedraHandler() },
		});
		await tap("Open");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["opened", "Open"]);
	});

	it("does nothing while it is off, and says so", async () => {
		const { log } = await drawPhone({
			defaultOpen: true,
			entries: [{ name: "New" }, { name: "Delete", disabled: true }],
		});
		await tap("Delete");
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["opened"]]);
		expect(classesOf("Delete")).toContain("ui-disabled");
		expect(classesOf("New")).not.toContain("ui-disabled");
	});

	it("is off with the whole menu, and on again with it", async () => {
		const { log, rerender } = await drawPhone({ open: true, disabled: true });
		await tap("Open");
		expect(log).toEqual(["opened"]);
		expect(classesOf("Open")).toContain("ui-disabled");
		await rerender({ disabled: false });
		await tap("Open");
		expect(log).toContain("Open");
	});

	it("does nothing when the finger scrolls the list from it", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		await fireEvent(byId("Open"), "touchstart");
		await fireEvent(byId("Open"), "touchmove");
		// Lynx ends the touch so once a scroll view takes it over, and sends no tap.
		await fireEvent(byId("Open"), "touchcancel");
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["opened"]]);
	});

	it("takes nothing with the right button of a mouse", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.rightClick(byId("Open"));
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["opened"]]);
	});
});

describe.each(["Android", "macOS"] as const)("A button in a menu's item on %s", (platform) => {
	async function press(id: string, props: MenuPageProps) {
		if (platform === "Android") {
			const { log } = await drawPhone({ defaultOpen: true, ...props });
			await tap(id);
			return log;
		}
		const { log, desktop } = await drawDesktop({ defaultOpen: true, ...props });
		await desktop.click(byId(id));
		return log;
	}

	it("hears the press once, before the item takes it", async () => {
		const log: string[] = [];
		const pin = (name: string) => ({ ontap: () => void log.push(`pin ${name}`) });
		await press("pin Open", { parts: { pin }, log });
		expect(log).toEqual(["opened", "pin Open", "Open", "close item-press", "closed"]);
	});

	it("keeps the press from the item when it catches it", async () => {
		const heard: string[] = [];
		const pin = (name: string) => ({ oncatchtap: () => void heard.push(name) });
		const log = await press("pin Open", { parts: { pin } });
		expect([heard, log]).toEqual([["Open"], ["opened"]]);
		expect(isShown("popup")).toBe(true);
	});
});
