// A popup's focus in the terminal: into it, through it with Tab, out of it and back.
import type { ScrollBoxRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import FocusPopup from "./fixtures/focus-popup.svelte";

/** The app, and what presses a key and says what has focus then. */
async function draw(props: Record<string, unknown> = {}) {
	const pressed: string[] = [];
	const { setup, frame } = await drawnText(FocusPopup, { pressed, ...props });
	const { renderer, mockInput: keys } = setup;
	const byId = (id: string) => renderer.root.findDescendantById(id)!;
	const focused = async () => {
		await frame();
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	const after = async (press: () => void) => {
		press();
		return focused();
	};
	return {
		pressed,
		byId,
		focused,
		mouse: setup.mockMouse,
		isOpen: () => renderer.root.findDescendantById("popup") !== undefined,
		tab: (shift = false) => after(() => keys.pressTab({ shift })),
		enter: () => after(() => keys.pressEnter()),
		escape: async () => {
			keys.pressEscape();
			// A lone Escape is known only once no more of a sequence follows.
			await new Promise((resolve) => setTimeout(resolve, 60));
			return focused();
		},
		/** Focus on the trigger, and Enter there. */
		open: () => {
			byId("trigger").focus();
			return after(() => keys.pressEnter());
		},
	};
}

describe("a popup's focus", () => {
	it("goes to its first button, which the Enter that opened it doesn't press", async () => {
		const app = await draw();
		expect(await app.open()).toBe("first");
		expect(app.pressed).toEqual([]);
		expect(await app.escape()).toBe("trigger");
		expect(app.isOpen()).toBe(false);
	});

	it("goes to the popup's box when nothing in it takes focus", async () => {
		const app = await draw({ empty: true, closable: false });
		expect(await app.open()).toBe("popup");
	});

	it("goes where `initialFocus` and `finalFocus` say", async () => {
		const inputs: string[] = [];
		const app = await draw({
			initialFocus: (input: string) => {
				inputs.push(input);
				return false;
			},
			finalFocus: false,
		});
		expect(await app.open()).toBe("trigger");
		app.byId("second").focus();
		await app.escape();
		expect(inputs).toEqual(["keyboard"]);
		expect(await app.focused()).not.toBe("trigger");
	});

	it("goes on with Tab from the popup to what comes after its trigger, which closes it", async () => {
		const app = await draw();
		await app.open();
		expect([await app.tab(), await app.tab()]).toEqual(["second", "close"]);
		expect(await app.tab()).toBe("after");
		expect(app.isOpen()).toBe(false);
	});

	it("goes back with Shift+Tab to the trigger, and in again with Tab", async () => {
		const app = await draw();
		await app.open();
		expect(await app.tab(true)).toBe("trigger");
		expect(app.isOpen()).toBe(true);
		expect(await app.tab()).toBe("first");
		await app.tab(true);
		expect(await app.tab(true)).toBe("before");
		expect(app.isOpen()).toBe(false);
	});

	it.each([true, "trap-focus"])("stays in a popup with modal=%s", async (modal) => {
		const app = await draw({ modal });
		await app.open();
		expect([await app.tab(), await app.tab(), await app.tab()]).toEqual([
			"second",
			"close",
			"first",
		]);
		expect(await app.tab(true)).toBe("close");
	});

	it("goes to the popup's box when the focused button goes away", async () => {
		const app = await draw();
		await app.open();
		await app.tab();
		expect(await app.enter()).toBe("popup");
		expect(app.isOpen()).toBe(true);
		expect(await app.tab()).toBe("first");
	});

	it("goes where a press outside puts it", async () => {
		const app = await draw();
		await app.open();
		const { x, y } = app.byId("after");
		await app.mouse.click(x, y);
		expect(await app.focused()).toBe("after");
		expect(app.isOpen()).toBe(false);
	});
});

describe("a modal popup", () => {
	it("keeps presses and the wheel from what is below it, and closes on the press", async () => {
		const app = await draw({ modal: true });
		await app.open();
		const list = app.byId("list") as ScrollBoxRenderable;
		await app.mouse.scroll(list.x, list.y, "down");
		expect(list.scrollTop).toBe(0);
		const { x, y } = app.byId("after");
		await app.mouse.click(x, y);
		await app.focused();
		expect(app.pressed).toEqual([]);
		expect(app.isOpen()).toBe(false);
		await app.mouse.scroll(list.x, list.y, "down");
		expect(list.scrollTop).toBeGreaterThan(0);
	});
});
