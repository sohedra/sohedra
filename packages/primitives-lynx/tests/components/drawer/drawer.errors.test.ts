import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawPhone, isShown, tap } from "../../kit/kit-drawer.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import DrawerOrphan from "./fixtures/drawer-orphan.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("A part of a drawer out of its place", () => {
	it.each(["Backdrop", "Viewport", "Popup", "Content"] as const)(
		"Drawer.%s names Drawer.Root in its error",
		async (part) => {
			await expect(render(DrawerOrphan, { props: { part } })).rejects.toThrow(
				`<Drawer.${part}> must be placed within <Drawer.Root>`,
			);
		},
	);

	it.each(["Viewport", "Popup"] as const)(
		"Drawer.%s right in the root asks for a portal",
		async (part) => {
			await expect(render(DrawerOrphan, { props: { part, isInRoot: true } })).rejects.toThrow(
				new RegExp(`<Drawer\\.${part}> must be placed within <D\\w+\\.Portal>`),
			);
		},
	);
});

describe("A drawer's warnings in development", () => {
	it("tell of a popup outside a viewport, which no finger can drag", async () => {
		const errored = vi.spyOn(console, "error").mockImplementation(() => {});
		const { unmount } = await drawPhone({ defaultOpen: true });
		expect(errored).not.toHaveBeenCalled();
		unmount();
		await drawPhone({ keepMounted: true, hasViewport: false });
		// It works as a dialog does.
		expect(isShown("popup")).toBe(false);
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
		expect(errored.mock.calls.join()).toContain(
			"<Drawer.Popup> expected to be rendered within <Drawer.Viewport>",
		);
	});

	it("tell that a new defaultSnapPoint does nothing once the drawer has started", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const errored = vi.spyOn(console, "error").mockImplementation(() => {});
		const { rerender } = await drawPhone({ snapPoints: [0.5, 1], defaultSnapPoint: 0.5 });
		await rerender({ defaultSnapPoint: 1 });
		await later();
		const told = [...warned.mock.calls, ...errored.mock.calls].join();
		expect(told).toContain("changing the default snapPoint state of an uncontrolled Drawer");
	});
});
