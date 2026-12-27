// What closes a dialog in the terminal: a press beside it, its Close and Escape, the topmost one alone.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import DialogDemo from "./fixtures/dialog-demo.svelte";

/** The demo, what it heard, and the mouse on it. */
async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	const { setup, frame } = await drawnText(DialogDemo, { log, ...props });
	const find = (id: string) => setup.renderer.root.findDescendantById(id);
	return {
		log,
		setup,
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
		find,
	};
}

describe("Dialog", () => {
	it("opens from its trigger, and closes from its Close", async () => {
		const { log, press, isShown } = await draw();
		await press("trigger");
		expect(isShown("popup")).toBe(true);
		await press("close");
		expect(log).toEqual(["outer:true:trigger-press", "outer:false:close-press"]);
		expect(isShown("popup")).toBe(false);
	});

	it.each(["backdrop", "viewport"])("closes on a press on its %s, not on its popup", async (id) => {
		const { log, press } = await draw({ defaultOpen: true, viewport: id === "viewport" });
		await press("title");
		expect(log).toEqual([]);
		// Without a Viewport, the popup lies at the top left.
		await press(id, 50, 20);
		expect(log).toEqual(["outer:false:outside-press"]);
	});

	it("stays open on a press beside it with `disablePointerDismissal`", async () => {
		const { log, press, back } = await draw({ defaultOpen: true, disablePointerDismissal: true });
		await press("backdrop");
		expect(log).toEqual([]);
		await back();
		expect(log).toEqual(["outer:false:escape-key"]);
	});

	it("closes one at a time, from the top", async () => {
		const { log, press, back } = await draw({ defaultOpen: true });
		await press("inner-trigger");
		await back();
		await back();
		expect(log).toEqual([
			"inner:true:trigger-press",
			"inner:false:escape-key",
			"outer:false:escape-key",
		]);
	});

	it("draws a nested dialog's backdrop only when it is forced to", async () => {
		const plain = await draw({ defaultOpen: true });
		await plain.press("inner-trigger");
		expect([plain.isShown("inner-popup"), plain.isShown("inner-backdrop")]).toEqual([true, false]);
	});

	it("draws it with `forceRender`", async () => {
		const { press, isShown, log } = await draw({ defaultOpen: true, inner: { forceRender: true } });
		await press("inner-trigger");
		expect(isShown("inner-backdrop")).toBe(true);
		await press("inner-backdrop");
		expect(log).toEqual(["inner:true:trigger-press", "inner:false:outside-press"]);
	});

	it("keeps a popover inside it apart: a press on the dialog closes that alone", async () => {
		const { log, press } = await draw({ defaultOpen: true });
		await press("popover-trigger");
		await press("popover");
		await press("title");
		expect(log).toEqual(["popover:true:trigger-press", "popover:false:outside-press"]);
	});

	it("takes no press on a disabled Close", async () => {
		const { log, press } = await draw({ defaultOpen: true, cannotClose: true });
		await press("close");
		expect(log).toEqual([]);
	});

	it("leaves the page alone when it isn't modal, and closes on a press there", async () => {
		const props = { defaultOpen: true, modal: false, backdrop: false, viewport: false };
		const { log, press } = await draw(props);
		await press("page", 40);
		expect(log).toEqual(["outer:false:outside-press", "page"]);
	});

	it("stays mounted and hidden with `keepMounted`", async () => {
		const { press, find } = await draw({ keepMounted: true });
		await press("trigger");
		const popup = find("popup");
		await press("close");
		expect(find("popup")).toBe(popup);
		expect(popup!.visible).toBe(false);
	});

	it("gives focus to a trigger that came after it, once it closes", async () => {
		const { setup, press } = await draw({ defaultOpen: true, isTriggerLast: true });
		await press("close");
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("trigger");
	});
});
