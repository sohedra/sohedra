import { describe, expect, it } from "vitest";

import { type DialogAppProps, drawDialog } from "../../kit/kit-dialog.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogOverList from "./fixtures/dialog-over-list.svelte";

const BESIDE: DialogAppProps = {
	backdrop: false,
	viewport: false,
	popup: { top: 5, left: 3 },
};

describe("Dialog.Root", () => {
	it.each([
		{ modal: true, hears: [] },
		{ modal: "trap-focus", hears: ["before", "after"] },
		{ modal: false, hears: ["before", "after"] },
	] as const)(
		"with modal=$modal leaves the page around the popup: $hears",
		async ({ modal, hears }) => {
			const { log, click } = await drawDialog({
				...BESIDE,
				root: { modal, disablePointerDismissal: true, defaultOpen: true },
			});
			await click("before");
			await click("after");
			expect(log).toEqual(hears);
		},
	);

	it.each([
		{ modal: true, scrolls: false },
		{ modal: false, scrolls: true },
	])("with modal=$modal lets the wheel scroll the page: $scrolls", async ({ modal, scrolls }) => {
		const { act, mouse, screen, click } = await drawScreen(DialogOverList, { modal });
		await click("trigger");
		await act(() => mouse.scroll(1, 3, "down"));
		expect(screen()[1]).toMatch(scrolls ? /^row 1/ : /^row 0/);
	});

	it("changes to modal and back while it is open", async () => {
		const { log, props, act, click, focus, press, focused } = await drawDialog({
			...BESIDE,
			root: { modal: false, disablePointerDismissal: true, defaultOpen: true },
		});
		props.root = { ...props.root, modal: true };
		await act();
		await click("after");
		expect(log).toEqual([]);
		await focus("cancel");
		await press("Tab");
		expect(focused()).toBe("name");
		props.root = { ...props.root, modal: false };
		await act();
		await click("after");
		expect(log).toEqual(["after"]);
	});

	it("closes on a press on the page once it stopped to cover that, with a Backdrop that goes too", async () => {
		const { props, act, click, isOpen, app } = await drawDialog({
			viewport: false,
			popup: { top: 5, left: 3 },
			root: { modal: "trap-focus" },
			open: true,
		});
		props.backdrop = false;
		await act();
		await click("after");
		expect(isOpen()).toBe(false);
		props.root = { modal: true };
		await act(() => app.setOpen(true));
		props.root = { modal: "trap-focus" };
		await act();
		await click("after");
		expect(isOpen()).toBe(false);
	});

	it("gives the page back as it closes", async () => {
		const { log, openByMouse, press, click } = await drawDialog();
		await openByMouse();
		await press("Escape");
		await click("after");
		expect(log).toEqual(["false:escape-key", "after"]);
	});
});

describe("Dialog.Popup without a Viewport", () => {
	it.each([
		{ by: "an offset", popup: { top: 5, left: 3 } },
		{ by: "a translation", popup: { translateX: 3, translateY: 5 } },
		{ by: "its own position", popup: { position: "absolute", top: 5, left: 3 } },
	] as const)(
		"lies where $by puts it, and leaves the page the mouse elsewhere",
		async ({ popup }) => {
			const { log, click, boxOf, press, linesOf } = await drawDialog({
				...BESIDE,
				popup,
				root: { modal: false, disablePointerDismissal: true },
			});
			await click("trigger");
			expect(boxOf("popup").slice(0, 2)).toEqual([3, 5]);
			await click("before");
			await click("save");
			await click("trigger");
			expect(linesOf("popup")).toBeNull();
			await press("Escape");
			expect(log).toEqual(["true:trigger-press", "before", "save", "false:trigger-press"]);
		},
	);

	it("leaves the page the mouse beside a box of the app's around it", async () => {
		const { log, click, clickAt } = await drawDialog({
			...BESIDE,
			frame: true,
			popup: {},
			root: { modal: false, disablePointerDismissal: true, defaultOpen: true },
		});
		await clickAt(40, 1);
		expect(log).toEqual(["page"]);
		await click("save");
		expect(log).toEqual(["page", "save"]);
	});

	it.each([
		{ by: "an offset", popup: { top: 5 } },
		{ by: "its own position", popup: { position: "absolute", top: 5 } },
		{ by: "the edge of the screen", popup: { position: "absolute", top: 5, right: 0 } },
	] as const)("breaks its lines at the screen's width, placed by $by", async ({ popup }) => {
		const { linesOf, click } = await drawDialog({ ...BESIDE, popup }, { width: 16, height: 16 });
		await click("trigger");
		expect(linesOf("popup")!.slice(0, 4)).toEqual(["Rename the", "file", "It keeps its", "place."]);
	});
});

describe("Dialog.Viewport", () => {
	it("covers the screen, also after that changed its size", async () => {
		const { setup, act, openByMouse, boxOf, clickAt, isOpen } = await drawDialog();
		await openByMouse();
		expect(boxOf("popup").slice(0, 2)).toEqual([15, 5]);
		await act(() => setup.resize(80, 24));
		expect(boxOf("viewport")).toEqual([0, 0, 80, 24]);
		expect(boxOf("backdrop")).toEqual([0, 0, 80, 24]);
		expect(boxOf("popup").slice(0, 2)).toEqual([30, 9]);
		await clickAt(79, 23);
		expect(isOpen()).toBe(false);
	});

	it("scrolls a popup higher than the screen, as the app's scrollbox", async () => {
		const { click, act, mouse, linesOf } = await drawScreen(
			DialogOverList,
			{ isLong: true },
			{ width: 40, height: 10 },
		);
		await click("trigger");
		expect(linesOf("viewport")!.join(" ")).toContain("line 0");
		for (let i = 0; i < 30; i++) {
			await act(() => mouse.scroll(5, 5, "down"));
		}
		expect(linesOf("viewport")!.join(" ")).toContain("Done");
		await click("done");
		expect(linesOf("popup")).toBeNull();
	});
});
