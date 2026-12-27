// AlertDialog.Root: always modal, and no press beside it closes it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import AlertDialogDemo from "./fixtures/alert-dialog-demo.svelte";

/** The demo, what it heard, and the mouse on it. */
async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(AlertDialogDemo, { log, ...props });
	const find = (id: string) => setup.renderer.root.findDescendantById(id);
	return {
		log,
		press: async (id: string, x = 0, y = 0) => {
			const box = find(id)!;
			await setup.mockMouse.click(box.x + x, box.y + y);
			await frame();
		},
		back: async () => {
			setup.mockInput.pressEscape();
			// A lone Escape is known only once no more of a sequence follows.
			await new Promise((resolve) => setTimeout(resolve, 60));
			await frame();
		},
		isShown: (id: string) => find(id)?.visible === true,
	};
}

describe("AlertDialog.Root", () => {
	it("opens from its trigger, and closes from its Close or Escape", async () => {
		const { log, press, back, isShown } = await draw();
		await press("trigger");
		await press("close");
		expect(isShown("popup")).toBe(false);
		await press("trigger");
		await back();
		expect(log).toEqual([
			"true:trigger-press",
			"false:close-press",
			"true:trigger-press",
			"false:escape-key",
		]);
	});

	it.each(["backdrop", "viewport"])("stays open on a press on its %s", async (id) => {
		const { log, press, isShown } = await draw({ defaultOpen: true });
		await press(id);
		expect(log).toEqual([]);
		expect(isShown("popup")).toBe(true);
	});
});
