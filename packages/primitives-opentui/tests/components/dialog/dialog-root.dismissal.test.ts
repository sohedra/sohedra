import { describe, expect, it } from "vitest";

import { type DialogAppProps, drawDialog } from "../../kit/kit-dialog.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogConfirms from "./fixtures/dialog-confirms.svelte";

/** A dialog beside the page, below its trigger, with nothing over the page. */
const BESIDE: DialogAppProps = { backdrop: false, viewport: false, popup: { top: 5 } };

const draw = (props: DialogAppProps = {}) =>
	drawDialog({ ...props, root: { defaultOpen: true, ...props.root } });

describe("Dialog.Root", () => {
	it.each([
		{ on: "its backdrop", props: { viewport: false, popup: { top: 5 } } },
		{ on: "its viewport", props: {} },
		{ on: "the page below, without either", props: BESIDE },
	] satisfies { on: string; props: DialogAppProps }[])(
		"closes on a press on $on, not on the popup",
		async ({ props }) => {
			const { log, click, clickAt, isOpen } = await draw(props);
			await click("title");
			expect(isOpen()).toBe(true);
			await clickAt(49, 15);
			expect(isOpen()).toBe(false);
			expect(log).toEqual(["false:outside-press"]);
		},
	);

	it.each([
		{ modal: true, tells: ["false:outside-press"] },
		{ modal: "trap-focus", tells: ["false:outside-press", "after"] },
		{ modal: false, tells: ["false:outside-press", "after"] },
	] as const)(
		"with modal=$modal closes on a press on a button of the page, which hears it: $tells",
		async ({ modal, tells }) => {
			const { log, click } = await draw({ ...BESIDE, root: { modal } });
			await click("after");
			expect(log).toEqual(tells);
		},
	);

	it("closes on a press of the main button alone", async () => {
		const { clickAt, isOpen } = await draw();
		await clickAt(49, 15, 2);
		await clickAt(49, 15, 1);
		expect(isOpen()).toBe(true);
		await clickAt(49, 15, 0);
		expect(isOpen()).toBe(false);
	});

	it("stays open when a press that began in it ends beside it", async () => {
		const { act, mouse, boxOf, isOpen } = await draw();
		const [x, y] = boxOf("title");
		await act(() => mouse.drag(x, y, 49, 15));
		expect(isOpen()).toBe(true);
	});

	it.each([true, "trap-focus", false] as const)(
		"with `disablePointerDismissal` and modal=%s closes on Escape alone",
		async (modal) => {
			const { log, press, clickAt, isOpen } = await draw({
				...BESIDE,
				root: { modal, disablePointerDismissal: true },
			});
			await clickAt(49, 15);
			await clickAt(40, 0);
			expect(isOpen()).toBe(true);
			log.length = 0;
			await press("Escape");
			expect(log).toEqual(["false:escape-key"]);
		},
	);

	it("closes on Escape with focus in a text field, on the popup, on the page or nowhere", async () => {
		const { log, app, act, focus, press, setup, isOpen } = await drawDialog();
		for (const id of ["name", "popup", "after", null]) {
			await act(() => app.setOpen(true));
			if (id) {
				await focus(id);
			} else {
				await act(() => setup.renderer.currentFocusedRenderable?.blur());
			}
			await press("Escape");
			expect(isOpen()).toBe(false);
		}
		expect(log).toEqual(Array(4).fill("false:escape-key"));
	});

	it("hears an Escape that the app's own listener stopped as none", async () => {
		const { setup, press, isOpen } = await draw();
		const stop = (key: { name: string; stopPropagation(): void }) => key.stopPropagation();
		setup.renderer.keyInput.prependListener("keypress", stop);
		await press("Escape");
		expect(isOpen()).toBe(true);
		setup.renderer.keyInput.off("keypress", stop);
		await press("Escape");
		expect(isOpen()).toBe(false);
	});

	it("takes neither keys nor presses while it is closed", async () => {
		const { log, press, click } = await drawDialog();
		await press("Escape");
		await click("after");
		expect(log).toEqual(["after"]);
	});

	it("can ask before it closes, and has focus where it was once the answer is no", async () => {
		const { log, act, mouse, click, type, press, linesOf, focused, focus } = await drawScreen(
			DialogConfirms,
			{},
			{ width: 50, height: 16 },
		);
		await click("trigger");
		await focus("draft");
		await type("hi");
		await act(() => mouse.click(49, 15));
		expect(log).toEqual([]);
		expect(linesOf("question")).toEqual(["Discard?", "Go back"]);
		await press("Enter");
		expect(linesOf("question")).toBeNull();
		expect(focused()).toBe("draft");
	});
});
