import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogWithControls from "./fixtures/dialog-with-controls.svelte";

/** The popups that are in the dialog's popup, by the id of what opens each. */
const POPUPS = [
	{ kind: "select", opener: "theme", popup: "themes" },
	{ kind: "menu", opener: "more", popup: "actions" },
	{ kind: "popover", opener: "help", popup: "tip" },
	{ kind: "alert", opener: "delete", popup: "sure" },
] as const;

const draw = (props: { modal?: boolean } = {}) =>
	drawScreen(DialogWithControls, props, { width: 60, height: 20 });

describe("Dialog.Popup", () => {
	it("leaves its controls their keys and the mouse", async () => {
		const { log, focus, type, press, click, act, mouse, boxOf, focused } = await draw();
		await focus("name");
		await type("a b");
		await press("Enter");
		expect(log.splice(0)).toEqual(["a", "a ", "a b"].map((text) => `name:${text}:none`));
		await focus("wrap");
		await press("Space");
		await click("wrap");
		expect(log.splice(0)).toEqual(["wrap:true:none", "wrap:false:none"]);
		await focus("thumb");
		await press("Right");
		expect(log.splice(0)).toEqual(["size:6:keyboard"]);
		const [x, y] = boxOf("control");
		await act(() => mouse.drag(x + 6, y, x + 2, y + 3));
		expect(log.at(-1)).toMatch(/^size:\d:drag$/);
		expect(focused()).toBe("thumb");
		expect(log.some((entry) => entry.startsWith("dialog"))).toBe(false);
	});

	it.each(POPUPS)(
		"stays open as a $kind in it closes by Escape, the first of two",
		async ({ kind, opener, popup }) => {
			const { log, focus, press, linesOf, focused } = await draw();
			await focus(opener);
			await press("Enter");
			expect(linesOf(popup)).not.toBeNull();
			log.length = 0;
			await press("Escape");
			expect(linesOf(popup)).toBeNull();
			expect(focused()).toBe(opener);
			expect(log).toEqual([`${kind}:false:escape-key`]);
			await press("Escape");
			expect(log.at(-1)).toBe("dialog:false:escape-key");
			expect(linesOf("popup")).toBeNull();
		},
	);

	it.each(POPUPS)(
		"stays open on a press in a $kind that lies over it",
		async ({ opener, popup }) => {
			const { log, click, act, mouse, boxOf, linesOf } = await draw();
			await click(opener);
			log.length = 0;
			const [x, y] = boxOf(popup);
			await act(() => mouse.click(x, y));
			expect(linesOf("popup")).not.toBeNull();
			expect(linesOf(popup)).not.toBeNull();
			expect(log).toEqual([]);
		},
	);

	it("stays open as a press on it closes a popover in it", async () => {
		const { log, click, linesOf } = await draw();
		await click("help");
		log.length = 0;
		await click("name");
		expect(linesOf("tip")).toBeNull();
		expect(linesOf("popup")).not.toBeNull();
		expect(log).toEqual(["popover:false:outside-press"]);
	});

	it("closes together with a popover in it on a press beside both", async () => {
		const { log, click, act, mouse } = await draw();
		await click("help");
		log.length = 0;
		await act(() => mouse.click(59, 19));
		expect([...log].sort()).toEqual(["dialog:false:outside-press", "popover:false:outside-press"]);
	});

	it("stays open as an item of a select, a menu or a combobox in it is chosen", async () => {
		const { log, click, focus, type, press, linesOf, focused } = await draw();
		await click("theme");
		await click("dark");
		expect(focused()).toBe("theme");
		await click("more");
		await click("reset");
		expect(focused()).toBe("more");
		await focus("font");
		await type("s");
		expect(linesOf("fonts")).toEqual(["Sans"]);
		await press("Down");
		await press("Enter");
		expect(linesOf("popup")).not.toBeNull();
		expect(log).toContain("theme:dark:item-press");
		expect(log).toContain("reset");
		expect(log).toContain("font:Sans:item-press");
		expect(log.some((entry) => entry.startsWith("dialog"))).toBe(false);
	});

	it("that isn't modal stays open too, as focus goes into a popup in it", async () => {
		const { log, focus, press, click, linesOf } = await draw({ modal: false });
		await focus("theme");
		await press("Enter");
		await press("Down");
		await press("Enter");
		await click("more");
		await press("Escape");
		await click("help");
		expect(linesOf("popup")).not.toBeNull();
		expect(log.some((entry) => entry.startsWith("dialog"))).toBe(false);
	});
});
