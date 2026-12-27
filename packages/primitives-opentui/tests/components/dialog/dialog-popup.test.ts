// Dialog.Popup in the terminal: where it lies, and the focus it takes and gives back.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import DialogDemo from "./fixtures/dialog-demo.svelte";

describe("Dialog.Popup", () => {
	it("lies where its Viewport puts it, over the app", async () => {
		const { frame } = await drawnText(DialogDemo, { defaultOpen: true });
		expect(await frame()).toMatchInlineSnapshot(`
			"Delete
			Page








			                    Delete the file?
			                    It is gone for good.
			                    More
			                    Why
			                    Delete"
		`);
	});

	it("takes focus, keeps Tab, and gives focus back", async () => {
		const { setup, frame } = await drawnText(DialogDemo, {});
		const { renderer, mockInput } = setup;
		const focused = async (press: () => void) => {
			press();
			await frame();
			return renderer.currentFocusedRenderable?.id;
		};
		const tab = () => focused(() => mockInput.pressTab());
		const enter = () => focused(() => mockInput.pressEnter());
		renderer.root.findDescendantById("trigger")!.focus();
		expect(await enter()).toBe("inner-trigger");
		expect([await tab(), await tab(), await tab()]).toEqual([
			"popover-trigger",
			"close",
			"inner-trigger",
		]);
		expect(await enter()).toBe("inner-close");
		expect(await enter()).toBe("inner-trigger");
		await tab();
		await tab();
		expect(await enter()).toBe("trigger");
	});

	it("keeps presses from the app below a modal dialog", async () => {
		const log: string[] = [];
		const props = { defaultOpen: true, backdrop: false as const, viewport: false, log };
		const { setup, frame } = await drawnText(DialogDemo, props);
		const page = setup.renderer.root.findDescendantById("page")!;
		await setup.mockMouse.click(page.x + 40, page.y);
		await frame();
		expect(log).toEqual(["outer:false:outside-press"]);
	});
});
