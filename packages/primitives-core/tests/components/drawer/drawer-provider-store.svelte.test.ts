// DrawerProviderStore: active while any of its drawers is open, its registry of drawers (which
// holds none it was told to remove) and the visual state it passes to the Indent parts.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { DrawerProviderStore } from "../../../src/components/drawer/index.js";
import { createChangeEventDetails } from "../../../src/foundation/kernel/index.js";
import { createDrawer, type DrawerOptions, type DrawerProps } from "../../kit/kit-dialog.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

const close = (reason: "close-press" | "escape-key" = "close-press") =>
	createChangeEventDetails(reason, event());

// V8's `gc` through Node. A `WeakRef` keeps its target until the current job ends, so each pass
// waits a macrotask first (`setImmediate`: the core setup stubs `setTimeout`).
interface NodeProcess {
	getBuiltinModule(id: "node:v8"): { setFlagsFromString: (flags: string) => void };
	getBuiltinModule(id: "node:vm"): { runInNewContext: (code: string) => () => void };
}
declare const process: NodeProcess;
declare function setImmediate(callback: () => void): unknown;

async function collectGarbage() {
	process.getBuiltinModule("node:v8").setFlagsFromString("--expose-gc");
	const gc = process.getBuiltinModule("node:vm").runInNewContext("gc");
	for (let i = 0; i < 3; i += 1) {
		await new Promise<void>((resolve) => {
			setImmediate(resolve);
		});
		gc();
	}
}

/** The drawer as Drawer.Root builds it, with its dialog, connected; open unless `open` is false. */
function setup(initial: Partial<DrawerProps> = {}, options: DrawerOptions = {}) {
	return createDrawer(initial, options);
}

describe("DrawerProviderStore", () => {
	it("stays active until every open drawer is closed or removed", () => {
		const provider = new DrawerProviderStore();
		const first = setup({}, { provider });
		const second = setup({}, { provider });
		expect(provider.active).toBe(true);
		first.dialog.popup.setOpen(false, close() as never);
		flushSync();
		expect(provider.active).toBe(true);
		provider.removeDrawer(second.drawer);
		expect(provider.active).toBe(false);
	});

	it("ignores redundant registry updates without disturbing active state", () => {
		const provider = new DrawerProviderStore();
		const drawer = {};
		provider.setDrawerOpen(drawer, true);
		provider.setDrawerOpen(drawer, true);
		expect(provider.active).toBe(true);
		provider.removeDrawer({});
		expect(provider.active).toBe(true);
		provider.setDrawerOpen(drawer, false);
		expect(provider.active).toBe(false);
	});

	it("releases closed drawers once they are removed", async () => {
		const provider = new DrawerProviderStore();
		const drawerRefs: WeakRef<object>[] = [];
		// In a function of its own so no local keeps the last drawer alive.
		(() => {
			for (let i = 0; i < 10; i += 1) {
				const drawer = {};
				drawerRefs.push(new WeakRef(drawer));
				provider.setDrawerOpen(drawer, false);
				provider.removeDrawer(drawer);
			}
		})();
		expect(drawerRefs).toHaveLength(10);

		await collectGarbage();

		expect(drawerRefs.filter((ref) => ref.deref() !== undefined)).toHaveLength(0);
	});

	it("normalizes the visual state and tells listeners only of changes", () => {
		const provider = new DrawerProviderStore();
		const listener = vi.fn();
		provider.visualState.subscribe(listener);
		provider.setVisualState({ swipeProgress: 0.25 });
		provider.setVisualState({ swipeProgress: 0.25 });
		expect(listener).toHaveBeenCalledTimes(1);
		provider.setVisualState({ swipeProgress: Number.POSITIVE_INFINITY, frontmostHeight: 120 });
		expect(provider.visualState.value).toEqual({ swipeProgress: 0, frontmostHeight: 120 });
	});
});
