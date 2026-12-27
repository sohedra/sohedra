// Popover.Trigger with `openOnHover` in the terminal: the mouse opens it, keeps it on its way there and
// closes it, and a click pins it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import PopoverHover from "./fixtures/popover-hover.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(PopoverHover, { log, ...props });
	const moveTo = async (x: number, y: number) => {
		await setup.mockMouse.moveTo(x, y);
		await frame();
	};
	return { log, setup, moveTo, click: setup.mockMouse.click.bind(setup.mockMouse) };
}

describe("Popover.Trigger with openOnHover", () => {
	it("opens it without taking focus or the backdrop's presses", async () => {
		const { log, moveTo, setup } = await draw();
		await moveTo(6, 4);
		expect(log).toEqual(["true:trigger-hover"]);
		expect(setup.renderer.currentFocusedRenderable).toBeNull();
		expect(setup.renderer.root.findDescendantById("backdrop")!.visible).toBe(false);
	});

	it("stays open while the mouse goes to the popup, and closes once it leaves that", async () => {
		const { log, moveTo } = await draw();
		await moveTo(11, 4);
		await moveTo(12, 4);
		await moveTo(13, 4);
		await moveTo(15, 4);
		await wait(80);
		expect(log).toEqual(["true:trigger-hover"]);
		await moveTo(40, 12);
		await wait(80);
		expect(log).toEqual(["true:trigger-hover", "false:trigger-hover"]);
	});

	it("waits `closeDelay` before it closes", async () => {
		const { log, moveTo } = await draw({ trigger: { closeDelay: 100 } });
		await moveTo(6, 4);
		await moveTo(6, 10);
		await wait(60);
		expect(log).toHaveLength(1);
		await wait(120);
		expect(log).toHaveLength(2);
	});

	it("is pinned by a click: leaving no longer closes it", async () => {
		const { log, moveTo, click } = await draw({ trigger: { delay: 0 } });
		await moveTo(6, 4);
		await wait(600);
		await click(6, 4);
		const pressed = log.length;
		await moveTo(40, 12);
		await wait(80);
		expect(log).toHaveLength(pressed);
	});

	it("opens on a click alone without `openOnHover`", async () => {
		const { log, moveTo, click } = await draw({ trigger: { openOnHover: false } });
		await moveTo(6, 4);
		expect(log).toEqual([]);
		await click(6, 4);
		expect(log).toEqual(["true:trigger-press"]);
	});
});
