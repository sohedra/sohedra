import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	holdClock,
	isShown,
	layOutSheet,
	moved,
	type DrawerPageProps,
} from "../../kit/kit-drawer.js";
import type { Desktop, Place } from "../../kit/kit-focus.js";
import { later } from "../../kit/kit-time.js";

holdClock();

const AT_REST = ["0px", "0px"];
const DOWN: Place = { x: 200, y: 400 };

/** The sheet, open and laid out, on a desktop. */
async function drawSheet(props: DrawerPageProps = {}) {
	const page = await drawDesktop({ defaultOpen: true, ...props });
	await layOutSheet();
	await later();
	return page;
}
/** Presses the main button on `id` and moves by `y`, slowly, without letting it go. */
async function pull(desktop: Desktop, id: string, y: number, over = id) {
	await desktop.hold(byId(id), DOWN);
	await desktop.drag(byId(over), DOWN);
	vi.advanceTimersByTime(2000);
	await desktop.drag(byId(over), { x: DOWN.x, y: DOWN.y + y });
}

describe("A mouse that drags a drawer", () => {
	it.each(["grip", "heading", "popup"])("takes the popup along by its %s", async (id) => {
		const { log, desktop } = await drawSheet();
		await pull(desktop, id, 100);
		expect(moved()).toEqual(["0px", "100px"]);
		expect(classesOf("popup")).toContain("ui-swiping");
		vi.advanceTimersByTime(2000);
		await desktop.release(byId(id), { x: DOWN.x, y: DOWN.y + 100 });
		expect([moved(), log.slice(1)]).toEqual([AT_REST, []]);
	});

	it("closes it past half its height, also when it lets go beside it", async () => {
		const told: string[] = [];
		const { log, desktop } = await drawSheet({
			onOpenChange: (_open, { event }) => told.push((event as { type: string }).type),
		});
		await pull(desktop, "grip", 230, "viewport");
		await desktop.release(byId("viewport"), { x: DOWN.x, y: DOWN.y + 230 });
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.slice(1)).toEqual(["close swipe", "closed"]);
		expect(told).toEqual(["mouseup"]);
	});

	it("lets go with its next press after a release outside the window", async () => {
		const { desktop } = await drawSheet();
		await pull(desktop, "grip", 100);
		await desktop.hover(null);
		expect(moved()).toEqual(["0px", "100px"]);
		vi.advanceTimersByTime(2000);
		await desktop.click(byId("heading"));
		expect([moved(), isShown("popup")]).toEqual([AT_REST, true]);
	});

	it("leaves the focus in the drawer", async () => {
		const { desktop } = await drawSheet();
		await pull(desktop, "grip", 100);
		await desktop.release(byId("grip"));
		expect(desktop.focused).toBe("popup");
	});
});

describe("A mouse that a drawer leaves alone", () => {
	it.each([
		{ what: "its content, whose text may be selected", id: "text" },
		{ what: "a field", id: "name" },
		{ what: "a button", id: "close" },
		{ what: "the page beside it", id: "viewport" },
	])("presses $what", async ({ id }) => {
		const { log, desktop } = await drawSheet();
		await pull(desktop, id, 300);
		expect(moved()).toEqual(AT_REST);
		await desktop.release(byId(id));
		expect(log.slice(1)).toEqual([]);
	});

	it.each([
		{ what: "a slider", id: "control", told: "done 70 drag" },
		{ what: "a number", id: "area", told: "done 100 scrub" },
	])("drags $what", async ({ id, told }) => {
		const { log, desktop } = await drawSheet({ swipeDirection: "right" });
		await desktop.hold(byId(id), { x: 140, y: 100 });
		await desktop.drag(byId("page"), { x: 240, y: 100 });
		expect(moved()).toEqual(AT_REST);
		await desktop.release(byId("page"), { x: 240, y: 100 });
		expect(log.at(-1)).toBe(told);
	});

	it("presses another button than the main one", async () => {
		const { desktop } = await drawSheet();
		await desktop.rightClick(byId("grip"));
		await desktop.drag(byId("grip"), { x: DOWN.x, y: DOWN.y + 100 });
		expect(moved()).toEqual(AT_REST);
	});
});
