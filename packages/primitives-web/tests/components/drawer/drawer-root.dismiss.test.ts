// Drawer.Root and the CloseWatcher: a close request from the platform closes the drawer, even one
// that onOpenChange cancels when the request can't be prevented.

import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DrawerRootChangeEventDetails } from "#lib/components/drawer/drawer-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { settle } from "../../kit/kit-frames.js";
import DrawerCloseWatcherDrawer from "./fixtures/drawer-close-watcher-drawer.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();
	return {
		userAgent: { ...actual.userAgent, os: { ...actual.userAgent.os, android: true } },
	};
});

class CloseWatcherStub extends EventTarget {
	static instances: CloseWatcherStub[] = [];
	active = true;

	constructor() {
		super();
		CloseWatcherStub.instances.push(this);
	}

	destroy() {
		this.active = false;
	}

	// As the browser: `cancel` first, cancelable only with history-action activation; otherwise the
	// watcher is destroyed before `close`.
	requestClose(cancelable: boolean) {
		if (!this.active) {
			return;
		}
		const cancelEvent = new Event("cancel", { cancelable });
		this.dispatchEvent(cancelEvent);
		if (cancelEvent.defaultPrevented) {
			return;
		}
		this.destroy();
		this.dispatchEvent(new Event("close"));
	}
}

describe("Drawer.Root CloseWatcher", () => {
	const win = window as Window & { CloseWatcher?: unknown };
	const original = win.CloseWatcher;

	beforeEach(() => {
		CloseWatcherStub.instances = [];
		win.CloseWatcher = CloseWatcherStub;
	});

	afterEach(() => {
		win.CloseWatcher = original;
	});

	const currentWatcher = () => CloseWatcherStub.instances[CloseWatcherStub.instances.length - 1];
	const requestClose = async (cancelable = true) => {
		currentWatcher().requestClose(cancelable);
		await settle();
	};

	it("closes when the watcher requests a close", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerCloseWatcherDrawer, { onOpenChange });
		await requestClose();
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
			false,
			expect.objectContaining({ reason: "close-watcher" }),
		);
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
		expect(currentWatcher().active).toBe(false);
	});

	it("keeps the same watcher active when a cancelable close request is canceled", async () => {
		let shouldCancel = true;
		const onOpenChange = vi.fn((_open: boolean, details: DrawerRootChangeEventDetails) => {
			if (shouldCancel) {
				details.cancel();
			}
		});
		await render(DrawerCloseWatcherDrawer, { onOpenChange });
		const watcher = currentWatcher();
		const count = CloseWatcherStub.instances.length;

		await requestClose();
		expect(onOpenChange).toHaveBeenCalledTimes(1);
		expect(page.getByRole("dialog").element()).not.toBe(null);
		expect(CloseWatcherStub.instances).toHaveLength(count);
		expect(watcher.active).toBe(true);

		shouldCancel = false;
		await requestClose();
		expect(onOpenChange).toHaveBeenCalledTimes(2);
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
		expect(watcher.active).toBe(false);
	});

	it("closes on a close request that cannot be prevented even if onOpenChange cancels it", async () => {
		const onOpenChange = vi.fn((_open: boolean, details: DrawerRootChangeEventDetails) => {
			details.cancel();
		});
		await render(DrawerCloseWatcherDrawer, { onOpenChange });
		await requestClose(false);
		expect(onOpenChange).toHaveBeenCalledTimes(1);
		const details = onOpenChange.mock.calls[0][1];
		expect((details.event as Event).cancelable).toBe(false);
		expect(details.isCanceled).toBe(false);
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
		expect(currentWatcher().active).toBe(false);
	});

	it.each([false, true])(
		"steps through content on back presses until one cannot be prevented (controlled: %s)",
		async (controlled) => {
			await render(DrawerCloseWatcherDrawer, { stepped: true, controlled });
			const watcher = currentWatcher();
			const count = CloseWatcherStub.instances.length;

			await requestClose();
			expect(page.getByRole("dialog").element()).toHaveTextContent("step 1");
			expect(CloseWatcherStub.instances).toHaveLength(count);
			expect(watcher.active).toBe(true);

			await requestClose(false);
			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
			expect(watcher.active).toBe(false);
		},
	);

	it("destroys the watcher on unmount", async () => {
		const onOpenChange = vi.fn((_open: boolean, details: DrawerRootChangeEventDetails) => {
			details.cancel();
		});
		const { unmount } = await render(DrawerCloseWatcherDrawer, { onOpenChange });
		const watcher = currentWatcher();
		await requestClose();
		expect(watcher.active).toBe(true);
		await unmount();
		expect(watcher.active).toBe(false);
	});
});
