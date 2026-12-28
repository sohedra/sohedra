// ContextMenu on Lynx: a finger that rests opens it where it is, one that moves or lifts doesn't.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import ContextMenuDemo from "./fixtures/context-menu-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Sends `event` from a finger at `x`, `y` on `id`: the fake Lynx puts it in the element's middle. */
async function finger(id: string, event: string, x: number, y: number) {
	await fireEvent.layout(byId(id), { left: x, top: y, width: 0, height: 0 });
	await fireEvent(byId(id), event);
}

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(ContextMenuDemo, { props: { log, ...props } });
	await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
	return log;
}
/** Rests a finger on `id` for longer than a long press takes. */
async function longPress(id: string) {
	await finger(id, "touchstart", 100, 200);
	await wait(550);
	await fireEvent(byId("page"), "layoutchange");
}

describe("ContextMenu.Root", () => {
	it("opens at a finger that rests, and closes as an item is tapped", async () => {
		const log = await draw();
		await longPress("card");
		expect(log).toEqual(["card:true:trigger-press"]);
		hostApp.answer("boundingClientRect", (_, element) =>
			element === byId("page")
				? { left: 0, top: 30, width: 390, height: 844 }
				: { left: 0, top: 0, width: 160, height: 120 },
		);
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 160, height: 120 });
		// Below the fingertip, over its edge a little; the page starts under a bar 30 high.
		await vi.waitFor(async () => {
			await fireEvent(byId("popup"), "layoutchange");
			expect(byId("positioner")).toHaveStyle({ left: "102px", top: "235px" });
		});
		await userEvent.tap(byId("copy"));
		expect(log.slice(1)).toEqual(["copy", "card:false:item-press"]);
	});

	it.each([
		{ how: "moves up", positioner: {}, side: "ui-side-bottom", top: "719px" },
		{
			how: "goes above it with `collisionAvoidance` to flip",
			positioner: { collisionAvoidance: { side: "flip" } },
			side: "ui-side-top",
			top: "675px",
		},
	] as const)("$how for a finger low on the page", async ({ positioner, side, top }) => {
		await draw({ positioner });
		await finger("card", "touchstart", 100, 790);
		await wait(550);
		await fireEvent.layout(byId("arrow"), { left: 0, top: 0, width: 12, height: 12 });
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 160, height: 120 });
		await vi.waitFor(async () => {
			await fireEvent(byId("popup"), "layoutchange");
			// To the left by as much as the arrow needs to point at the finger.
			expect(byId("positioner")).toHaveStyle({ left: "99px", top });
		});
		expect(String(byId("positioner").attribute("class"))).toContain(side);
	});

	it.each([
		{ name: "lifts", type: "touchend", y: 200 },
		{ name: "scrolls", type: "touchcancel", y: 200 },
		{ name: "moves", type: "touchmove", y: 215 },
	])("stays closed for a finger that $name", async ({ type, y }) => {
		const log = await draw();
		await finger("card", "touchstart", 100, 200);
		await finger("card", type, 100, y);
		await wait(550);
		await fireEvent(byId("page"), "layoutchange");
		expect(log).toEqual([]);
	});

	it("leaves a finger on a trigger inside to that one", async () => {
		const log = await draw({ isNested: true });
		await longPress("inner");
		expect(log).toEqual(["inner:true:trigger-press"]);
	});

	it("opens nothing while it is disabled", async () => {
		const log = await draw({ disabled: true });
		await longPress("card");
		expect(log).toEqual([]);
	});

	it("closes on a tap beside it", async () => {
		await draw();
		await longPress("card");
		await wait(550);
		await userEvent.tap(byId("backdrop"));
		expect(isShown("popup")).toBe(false);
	});
});
