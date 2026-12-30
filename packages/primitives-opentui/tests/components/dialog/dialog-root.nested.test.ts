import type { MouseEvent } from "@opentui/core";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogConfirms from "./fixtures/dialog-confirms.svelte";
import DialogInPopover from "./fixtures/dialog-in-popover.svelte";
import DialogNested from "./fixtures/dialog-nested.svelte";

const SCREEN = { width: 60, height: 20 };
const draw = (props: ComponentProps<typeof DialogNested> = {}) =>
	drawScreen(DialogNested, props, SCREEN);

describe("Dialog.Root", () => {
	it("in another closes before it on Escape, one key for each", async () => {
		const { log, click, press, focused } = await draw();
		await click("trigger 1");
		await click("trigger 2");
		await click("trigger 3");
		expect(focused()).toBe("close 3");
		log.length = 0;
		await press("Escape");
		expect(focused()).toBe("trigger 3");
		await press("Escape");
		expect(focused()).toBe("trigger 2");
		await press("Escape");
		expect(focused()).toBe("trigger 1");
		expect(log).toEqual(["3:false:escape-key", "2:false:escape-key", "1:false:escape-key"]);
	});

	it("in another closes before it on a press beside both, one press for each", async () => {
		const { log, act, mouse, click } = await draw();
		await click("trigger 1");
		await click("trigger 2");
		log.length = 0;
		await act(() => mouse.click(59, 19));
		expect(log).toEqual(["2:false:outside-press"]);
		await act(() => mouse.click(59, 19));
		expect(log).toEqual(["2:false:outside-press", "1:false:outside-press"]);
	});

	it("tells the one around it, and each popup, how they are nested", async () => {
		const { click, press, linesOf } = await draw();
		await click("trigger 1");
		expect(linesOf("state 1")).toEqual(["-"]);
		await click("trigger 2");
		expect(linesOf("state 1")).toEqual(["inner open"]);
		expect(linesOf("state 2")).toEqual(["nested"]);
		await click("trigger 3");
		expect(linesOf("state 2")).toEqual(["nested, inner open"]);
		await press("Escape");
		await press("Escape");
		expect(linesOf("state 1")).toEqual(["-"]);
	});

	it("draws a Backdrop only around the outermost, unless `forceRender` says so", async () => {
		const plain = await draw();
		await plain.click("trigger 1");
		await plain.click("trigger 2");
		expect(plain.find("backdrop 1")).toBeDefined();
		expect(plain.find("backdrop 2")).toBeUndefined();
		const forced = await draw({ forceRender: true });
		await forced.click("trigger 1");
		await forced.click("trigger 2");
		expect(forced.find("backdrop 2")).toBeDefined();
		forced.log.length = 0;
		await forced.act(() => forced.mouse.click(59, 19));
		expect(forced.log).toEqual(["2:false:outside-press"]);
	});

	it("keeps presses and the wheel from the dialog below a modal one", async () => {
		const { log, click, press } = await draw();
		await click("trigger 1");
		await click("trigger 2");
		log.length = 0;
		await click("close 1");
		expect(log).toEqual(["2:false:outside-press"]);
		await click("close 1");
		expect(log.at(-1)).toBe("1:false:close-press");
		await press("Escape");
		expect(log).toHaveLength(2);
	});

	it("that isn't modal, in one that isn't, closes alone as focus goes back to the outer one", async () => {
		const { log, click, focus, press, linesOf, focused } = await draw({ modal: false });
		await click("trigger 1");
		await click("trigger 2");
		log.length = 0;
		await focus("close 1");
		expect(linesOf("popup 2")).toBeNull();
		expect(linesOf("popup 1")).not.toBeNull();
		expect(focused()).toBe("close 1");
		await press("Escape");
		expect(log).toEqual(["2:false:focus-out", "1:false:escape-key"]);
	});

	it("takes those in it along as it closes, and has its trigger get focus", async () => {
		const { app, act, click, linesOf, focused } = await draw();
		await click("trigger 1");
		await click("trigger 2");
		await act(app.closeOuter);
		expect(linesOf("popup 1")).toBeNull();
		expect(linesOf("popup 2")).toBeNull();
		expect(focused()).toBe("trigger 1");
		await click("trigger 1");
		expect(linesOf("popup 2")).toBeNull();
		expect(linesOf("state 1")).toEqual(["-"]);
	});

	it.each([true, false])(
		"asks in a dialog in it or beside it before it closes, in it: %s",
		async (isInside) => {
			const { click, focus, type, press, linesOf, focused } = await drawScreen(
				DialogConfirms,
				{ isInside },
				SCREEN,
			);
			await click("trigger");
			await focus("draft");
			await type("hi");
			await press("Escape");
			expect(linesOf("question")).toEqual(["Discard?", "Go back"]);
			expect(focused()).toBe("go back");
			await press("Escape");
			expect(linesOf("question")).toBeNull();
			expect(linesOf("popup")).toEqual(["hi"]);
			expect(focused()).toBe("draft");
		},
	);

	describe("in a popover", () => {
		const drawInPopover = async (props: ComponentProps<typeof DialogInPopover> = {}) => {
			const screen = await drawScreen(DialogInPopover, props, SCREEN);
			await screen.click("filters");
			await screen.click("trigger");
			screen.log.length = 0;
			return screen;
		};

		it("closes alone on Escape, with focus in it or nowhere", async () => {
			const { log, act, setup, press, linesOf, focused, click } = await drawInPopover();
			await press("Escape");
			expect(linesOf("panel")).not.toBeNull();
			expect(focused()).toBe("trigger");
			await click("trigger");
			await act(() => setup.renderer.currentFocusedRenderable?.blur());
			await press("Escape");
			expect(linesOf("panel")).not.toBeNull();
			expect(log.filter((entry) => entry.includes("false"))).toEqual([
				"dialog:false:escape-key",
				"dialog:false:escape-key",
			]);
			await press("Escape");
			expect(linesOf("panel")).toBeNull();
		});

		it.each([
			{ on: "its Backdrop", props: {} },
			{ on: "its Viewport", props: { viewport: true } },
			{ on: "the page that it blocks", props: { backdrop: false } },
		])("closes alone on a press on $on", async ({ props }) => {
			const { log, act, mouse, linesOf } = await drawInPopover(props);
			await act(() => mouse.click(59, 19));
			expect(log).toEqual(["dialog:false:outside-press"]);
			expect(linesOf("panel")).not.toBeNull();
			await act(() => mouse.click(59, 19));
			expect(linesOf("panel")).toBeNull();
		});

		it("leaves the popover the next press after one that the app kept to the Portal", async () => {
			const portal = { onMouseDown: (event: MouseEvent) => event.stopPropagation() };
			const { log, act, mouse, press } = await drawInPopover({ portal });
			await act(() => mouse.click(59, 19));
			expect(log).toEqual([]);
			await press("Escape");
			await act(() => mouse.click(59, 19));
			expect(log).toEqual(["dialog:false:escape-key", "popover:false:outside-press"]);
		});
	});
});
