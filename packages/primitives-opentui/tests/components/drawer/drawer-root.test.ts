import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Drawer, type DrawerPopupState } from "../../../src/index.js";
import { drawDrawer } from "../../kit/kit-drawer.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DrawerMisplaced from "./fixtures/drawer-misplaced.svelte";
import DrawerNested from "./fixtures/drawer-nested.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Drawer.Root", () => {
	it("opens from its trigger, and closes from its Close, a press beside it, Escape and code", async () => {
		const { log, app, act, click, press, isOpen, focused } = await drawDrawer();
		for (const close of [
			() => click("close"),
			() => click("backdrop"),
			() => press("Escape"),
			() => act(app.close),
		]) {
			await click("trigger");
			expect(isOpen()).toBe(true);
			await close();
			expect(isOpen()).toBe(false);
			expect(focused()).toBe("trigger");
		}
		expect(log.filter((entry) => entry.startsWith("false"))).toEqual([
			"false:close-press",
			"false:outside-press",
			"false:escape-key",
			"false:imperative-action",
		]);
	});

	it("follows `open`, and stays as it is when the app cancels a change", async () => {
		const { props, app, act, press, isOpen } = await drawDrawer({ open: false });
		props.open = true;
		await act();
		expect(isOpen()).toBe(true);
		props.root = { onOpenChange: (_, details) => details.cancel() };
		await press("Escape");
		expect(isOpen()).toBe(true);
		await act(() => app.setOpen(false));
		expect(isOpen()).toBe(false);
	});

	it("keeps presses and Tab from the page, unless it isn't modal", async () => {
		const modal = await drawDrawer({ root: { defaultOpen: true, disablePointerDismissal: true } });
		await modal.click("page");
		expect(modal.log).toEqual([]);
		await modal.focus("close");
		await modal.press("Tab");
		expect(modal.focused()).toBe("close");
		const beside = await drawDrawer({
			viewport: false,
			backdrop: false,
			popup: { top: 12 },
			root: { defaultOpen: true, disablePointerDismissal: true, modal: false },
		});
		await beside.click("page");
		expect(beside.log).toEqual(["page"]);
		await beside.focus("close");
		await beside.press("Tab");
		expect(beside.focused()).not.toBe("close");
	});

	it("takes focus itself as it opens, and gives it where `initialFocus` and `finalFocus` say", async () => {
		const { props, focus, press, focused } = await drawDrawer();
		await focus("trigger");
		await press("Enter");
		expect(focused()).toBe("popup");
		await press("Tab");
		expect(focused()).toBe("close");
		await press("Enter");
		expect(focused()).toBe("trigger");
		props.popup = { initialFocus: true, finalFocus: false };
		await press("Enter");
		expect(focused()).toBe("close");
		await press("Escape");
		expect(focused()).toBeNull();
	});

	it("tells the popup's children which way it leaves, and whether it shows whole", async () => {
		const states: DrawerPopupState[] = [];
		const { props, act } = await drawDrawer({
			side: "top",
			snapPoint: 4,
			root: { defaultOpen: true, snapPoints: [4, 1] },
			onState: (state) => void states.push(state),
		});
		expect(states.at(-1)).toEqual({
			open: true,
			transitionStatus: undefined,
			expanded: false,
			nested: false,
			nestedDrawerOpen: false,
			nestedDrawerSwiping: false,
			swipeDirection: "up",
			swiping: false,
		});
		props.snapPoint = 1;
		await act();
		expect(states.at(-1)).toMatchObject({ expanded: true });
	});

	it("unmounts when the app says so, and tells once each change is done", async () => {
		const completed: boolean[] = [];
		const { app, act, click, press, isOpen } = await drawDrawer({
			root: {
				onOpenChange: (open, details) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
				onOpenChangeComplete: (open) => void completed.push(open),
			},
		});
		await click("trigger");
		await press("Escape");
		expect(isOpen()).toBe(true);
		await act(app.unmount);
		expect(isOpen()).toBe(false);
		expect(completed).toEqual([true, false]);
	});

	it("has a popup kept mounted hidden, in a Viewport or not", async () => {
		for (const viewport of [{}, false] as const) {
			const { find, isOpen, click, press } = await drawDrawer({ viewport, keepMounted: true });
			const popup = find("popup");
			expect(popup).toBeDefined();
			expect(isOpen()).toBe(false);
			await click("trigger");
			expect(isOpen()).toBe(true);
			await press("Escape");
			expect(isOpen()).toBe(false);
			expect(find("popup")).toBe(popup);
		}
	});

	it("in another tells that one so, and closes before it", async () => {
		const { log, click, press, linesOf, focused } = await drawScreen(DrawerNested, {});
		await click("trigger outer");
		expect(linesOf("state outer")).toEqual(["-"]);
		await click("trigger inner");
		expect(linesOf("state outer")).toEqual(["inner open"]);
		expect(linesOf("state inner")).toEqual(["nested"]);
		await press("Escape");
		expect(linesOf("state outer")).toEqual(["-"]);
		expect(focused()).toBe("trigger inner");
		await press("Escape");
		expect(log.filter((entry) => entry.includes("false"))).toEqual([
			"inner:false:escape-key",
			"outer:false:escape-key",
		]);
	});
});

describe("Drawer.createHandle", () => {
	it("opens a drawer from a trigger elsewhere, with its payload, and from code", async () => {
		const { app, act, click, press, linesOf, focused } = await drawScreen(DrawerNested, {});
		await click("detached");
		expect(linesOf("payload")).toEqual(["from far"]);
		await press("Escape");
		expect(focused()).toBe("detached");
		await act(() => app.handle.openWithPayload("from code"));
		expect(linesOf("payload")).toEqual(["from code"]);
		expect(app.handle.isOpen).toBe(true);
		await act(() => app.handle.close());
		expect(linesOf("payload")).toBeNull();
	});
});

describe("Drawer's parts", () => {
	it.each([
		{ name: "Popup", at: "nothing", needs: "Root" },
		{ name: "Popup", at: "root", needs: "Portal" },
		{ name: "Viewport", at: "nothing", needs: "Root" },
		{ name: "Viewport", at: "root", needs: "Portal" },
		{ name: "Content", at: "nothing", needs: "Root" },
	] as const)("throw for a $name outside a $needs", async ({ name, at, needs }) => {
		await expect(drawScreen(DrawerMisplaced, { part: Drawer[name], at })).rejects.toThrow(
			new RegExp(`<Drawer\\.${name}> must be placed within <\\w+\\.${needs}>`),
		);
	});

	it("throw for a Trigger with neither a Root nor a handle", async () => {
		await expect(drawScreen(DrawerMisplaced, { part: Drawer.Trigger })).rejects.toThrow("Trigger");
	});
});
