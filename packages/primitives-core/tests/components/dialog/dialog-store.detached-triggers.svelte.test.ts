// DialogStore with a handle: the Roots it attaches to over their lifetimes, and a payload opened
// through it, which a trigger mounting later doesn't replace.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { createDialogHandle } from "../../../src/components/dialog/index.js";
import { createDialog } from "../../kit/kit-dialog.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";

/** Silences the development warnings and returns their messages. */
function warnings() {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	onTestFinished(() => warn.mockRestore());
	return () => warn.mock.calls.map(([message]) => String(message));
}

describe("Dialog handle across Roots", () => {
	it("ignores openWithPayload() after the root unmounts and keeps the remounted root without payload", () => {
		const messages = warnings();
		const handle = createDialogHandle();
		createDialog({ handle }).disconnect();
		flushSync();

		handle.openWithPayload(8);
		expect(
			messages().filter((message) =>
				message.includes("openWithPayload() was called while no root using this handle"),
			),
		).toHaveLength(1);
		expect(handle.isOpen).toBe(false);

		const remounted = createDialog({ handle });
		expect(handle.isOpen).toBe(false);
		expect(remounted.store.popup.payload).toBe(undefined);
	});

	it("keeps the newer root attached after the older root unmounts", () => {
		warnings();
		const handle = createDialogHandle();
		const older = createDialog({ handle });
		const newer = createDialog({ handle });

		older.disconnect();
		flushSync();
		handle.open(null);
		flushSync();

		expect(newer.store.popup.open).toBe(true);
		expect(older.store.popup.open).toBe(false);
		expect(handle.isOpen).toBe(true);
	});

	it("restores control to the previous root when a newer overlapping root detaches", () => {
		const messages = warnings();
		const handle = createDialogHandle();
		const older = createDialog({ handle });
		const newer = createDialog({ handle });

		newer.disconnect();
		flushSync();
		newer.scheduler.runFrames();
		handle.open(null);
		flushSync();

		expect(older.store.popup.open).toBe(true);
		expect(newer.store.popup.open).toBe(false);
		expect(handle.isOpen).toBe(true);
		// A canceled transient overlap should not warn.
		expect(messages().some((message) => message.includes("more than one mounted root"))).toBe(
			false,
		);
	});
});

describe("programmatic payload", () => {
	const TRIGGER_DATA = { payload: "from trigger" };

	it("does not let a trigger that mounts while open replace the programmatic payload", () => {
		const handle = createDialogHandle();
		const { store } = createDialog({ handle });

		handle.openWithPayload("from openWithPayload");
		flushSync();
		store.popup.registerTrigger("trigger", element("trigger"), TRIGGER_DATA);
		flushSync();

		expect(store.popup.payload).toBe("from openWithPayload");
		expect(store.popup.activeTriggerId).toBe(null);
	});

	it("keeps the programmatic payload when a controlled dialog declines a close request", () => {
		const handle = createDialogHandle();
		const { store } = createDialog({
			handle,
			open: false,
			onOpenChange: (open, details) => {
				if (!open) {
					details.cancel();
				}
			},
		});

		handle.openWithPayload("from openWithPayload");
		flushSync();
		handle.close();
		flushSync();
		expect(handle.isOpen).toBe(true);

		store.popup.registerTrigger("trigger", element("trigger"), TRIGGER_DATA);
		flushSync();

		expect(store.popup.payload).toBe("from openWithPayload");
		expect(store.popup.activeTriggerId).toBe(null);
	});
});
