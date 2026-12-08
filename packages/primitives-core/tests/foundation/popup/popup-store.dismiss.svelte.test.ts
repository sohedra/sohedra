// The popup store's close requests: a close while closed is dropped before onOpenChange, the
// trigger a close that names none reports, and `preventUnmountOnClose()` called after the close.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { bound, type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import {
	type PopupBehavior,
	PopupStore,
	type PopupStoreProps,
} from "../../../src/foundation/popup/index.js";
import type { PopupChangeEventDetails } from "../../../src/foundation/popup/popup-types.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeScheduler } from "../../kit/kit-fake-platform.js";
import { element } from "../../kit/kit-stand-ins.js";

type Details = PopupChangeEventDetails<PlatformTypes>;
type Props = PopupStoreProps<Details> & { open: boolean | undefined };

const details = (reason: string, trigger?: Element) =>
	changeDetails(reason, "click", trigger) as Details;

const PLAIN: PopupBehavior = { outsidePress: "sloppy" };
const HOVERING: PopupBehavior = {
	outsidePress: "sloppy",
	hover: { mouseOnly: true, delay: "rest" },
};

/**
 * A popup store on its own. `accepts` is the app's binding: a value it refuses leaves `open` as it
 * was, as a function binding whose setter ignores it does, without `cancel()`.
 */
function setup(
	initial: Partial<Props> = {},
	options: { hover?: boolean; accepts?: (open: boolean) => boolean } = {},
) {
	const props = $state<Props>({
		open: undefined,
		defaultOpen: undefined,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		...initial,
	});
	const accepts = options.accepts ?? (() => true);
	const store = new PopupStore<unknown, PlatformTypes, Details>(() => props, {
		open: bound(
			() => props.open,
			(next) => {
				if (next === undefined || accepts(next)) {
					props.open = next;
				}
			},
		),
		defaultPopupId: "popup",
		tree: null,
		nested: false,
		platform: createFakePlatform(),
		kind: { name: "Test", behavior: options.hover ? HOVERING : PLAIN },
	});
	root(() => store.connect());
	flushSync();
	return { props, store, scheduler: store.platform.scheduler as FakeScheduler };
}

/** Registers `id` and opens the popup from it, as a press on that trigger does. */
function openFrom(store: PopupStore<unknown, PlatformTypes, Details>, id: string) {
	const trigger = element(id);
	const unregister = store.registerTrigger(id, trigger, { payload: undefined });
	store.setOpen(true, details(REASONS.triggerPress, trigger));
	flushSync();
	return { trigger, unregister };
}

describe("PopupStore", () => {
	describe("a close request while closed", () => {
		it("is dropped before onOpenChange, and announces nothing", () => {
			const onOpenChange = vi.fn();
			const heard = vi.fn();
			const { store } = setup({ onOpenChange });
			store.events.on("openchange", heard);

			expect(store.setOpen(false, details(REASONS.imperativeAction))).toBe(false);

			expect(onOpenChange).not.toHaveBeenCalled();
			expect(heard).not.toHaveBeenCalled();
		});

		it("is dropped while the popup is still mounted after its close", () => {
			const onOpenChange = vi.fn((_open: boolean, eventDetails: Details) => {
				eventDetails.preventUnmountOnClose();
			});
			const { store } = setup({ defaultOpen: true, onOpenChange });
			store.setOpen(false, details(REASONS.escapeKey));
			flushSync();
			expect(store.mounted).toBe(true);
			onOpenChange.mockClear();

			store.setOpen(false, details(REASONS.imperativeAction));

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("still cancels a pending hover open", () => {
			const { store, scheduler } = setup({}, { hover: true });
			const hover = store.hover!;
			const open = vi.fn();
			hover.openChangeTimeout.start(100, open);
			hover.setMouseMoveBlocked(false);

			store.setOpen(false, details(REASONS.imperativeAction));
			scheduler.advance(200);

			expect(open).not.toHaveBeenCalled();
			expect(hover.blockMouseMove).toBe(true);
		});

		it("is dropped after onOpenChange canceled the open", () => {
			const onOpenChange = vi.fn((open: boolean, eventDetails: Details) => {
				if (open) {
					eventDetails.cancel();
				}
			});
			const { store } = setup({ open: false, onOpenChange });
			store.setOpen(true, details(REASONS.triggerPress));
			onOpenChange.mockClear();

			store.setOpen(false, details(REASONS.imperativeAction));

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("is reported after the app's binding refused an open without canceling it", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ open: false, onOpenChange }, { accepts: (open) => !open });
			store.setOpen(true, details(REASONS.triggerPress));
			flushSync();
			expect(store.open).toBe(false);

			store.setOpen(false, details(REASONS.imperativeAction));

			// The store can't tell a refused open from one the app applies later.
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.imperativeAction }),
			);
		});

		it("is dropped once the app opened and closed the popup after refusing an open", () => {
			const onOpenChange = vi.fn();
			const { props, store } = setup({ open: false, onOpenChange }, { accepts: (open) => !open });
			store.setOpen(true, details(REASONS.triggerPress));
			props.open = true;
			flushSync();
			props.open = false;
			flushSync();
			onOpenChange.mockClear();

			store.setOpen(false, details(REASONS.imperativeAction));

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("is reported every time while the app's binding keeps the popup open", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ open: true, onOpenChange }, { accepts: (open) => open });

			store.setOpen(false, details(REASONS.escapeKey));
			flushSync();
			store.setOpen(false, details(REASONS.escapeKey));

			expect(store.open).toBe(true);
			expect(onOpenChange).toHaveBeenCalledTimes(2);
		});
	});

	describe("the trigger a close reports", () => {
		it("is the active trigger when the close names none", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			const { trigger } = openFrom(store, "a");

			store.setOpen(false, details(REASONS.escapeKey));

			expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ trigger }));
			expect(store.anchorElement).toBe(trigger);
		});

		it("is the element registered under the active trigger's id now, not an earlier one", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			const { unregister } = openFrom(store, "a");
			const replacement = element("a, again");
			unregister();
			store.registerTrigger("a", replacement, { payload: undefined });
			flushSync();

			store.setOpen(false, details(REASONS.escapeKey));

			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ trigger: replacement }),
			);
		});

		it("is none once the active trigger has unregistered", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			const { unregister } = openFrom(store, "a");
			unregister();
			flushSync();

			store.setOpen(false, details(REASONS.escapeKey));

			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ trigger: undefined }),
			);
		});

		it("is none while no trigger is active", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			store.registerTrigger("a", element("a"), { payload: undefined });
			store.registerTrigger("b", element("b"), { payload: undefined });
			// An opening that names no trigger, as a handle's `open(null)`.
			store.setOpen(true, details(REASONS.imperativeAction));
			flushSync();

			store.setOpen(false, details(REASONS.escapeKey));

			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ trigger: undefined }),
			);
		});

		it("is the one the close names, which becomes the active trigger", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			openFrom(store, "a");
			const b = element("b");
			store.registerTrigger("b", b, { payload: undefined });
			flushSync();

			store.setOpen(false, details(REASONS.triggerPress, b));

			expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ trigger: b }));
			expect(store.activeTriggerId).toBe("b");
		});
	});

	describe("preventUnmountOnClose() called after the close", () => {
		/** The popup open and mounted, its onOpenChange keeping the details of each close. */
		function setupLate(initial: Partial<Props> = {}, accepts?: (open: boolean) => boolean) {
			const closes: Details[] = [];
			const opens: Details[] = [];
			const onOpenChange = vi.fn((open: boolean, eventDetails: Details) => {
				(open ? opens : closes).push(eventDetails);
			});
			const result = setup({ defaultOpen: true, onOpenChange, ...initial }, { accepts });
			return { ...result, closes, opens, onOpenChange };
		}

		it("keeps the closed popup mounted until unmount()", () => {
			const { store, closes } = setupLate();
			store.setOpen(false, details(REASONS.escapeKey));
			flushSync();
			expect(store.preventUnmountingOnClose).toBe(false);

			closes[0].preventUnmountOnClose();
			flushSync();

			expect(store.preventUnmountingOnClose).toBe(true);
			expect(store.awaitingUnmount).toBe(false);
		});

		it("is ignored from a close onOpenChange canceled", () => {
			const { store, closes, onOpenChange } = setupLate();
			onOpenChange.mockImplementationOnce((_open, eventDetails) => {
				closes.push(eventDetails);
				eventDetails.cancel();
			});
			store.setOpen(false, details(REASONS.escapeKey));
			store.setOpen(false, details(REASONS.outsidePress));
			flushSync();
			expect(store.open).toBe(false);

			closes[0].preventUnmountOnClose();

			expect(store.preventUnmountingOnClose).toBe(false);
		});

		it("is ignored from an opening", () => {
			const { store, opens } = setupLate({ defaultOpen: false });
			store.setOpen(true, details(REASONS.triggerPress));
			flushSync();

			opens[0].preventUnmountOnClose();

			expect(store.preventUnmountingOnClose).toBe(false);
		});

		it("is ignored once the popup opened again", () => {
			const { store, closes } = setupLate();
			store.setOpen(false, details(REASONS.escapeKey));
			store.setOpen(true, details(REASONS.triggerPress));
			store.setOpen(false, details(REASONS.outsidePress));
			flushSync();

			closes[0].preventUnmountOnClose();

			expect(store.preventUnmountingOnClose).toBe(false);
		});

		it("still applies when a later close was dropped", () => {
			const { store, closes } = setupLate();
			store.setOpen(false, details(REASONS.escapeKey));
			store.setOpen(false, details(REASONS.outsidePress));
			flushSync();
			expect(closes).toHaveLength(1);

			closes[0].preventUnmountOnClose();

			expect(store.preventUnmountingOnClose).toBe(true);
		});

		it("lasts until the next opening when it comes after the popup unmounted", () => {
			const { store, closes } = setupLate();
			store.setOpen(false, details(REASONS.escapeKey));
			store.unmount();
			closes[0].preventUnmountOnClose();
			expect(store.preventUnmountingOnClose).toBe(true);

			store.setOpen(true, details(REASONS.triggerPress));
			flushSync();

			expect(store.preventUnmountingOnClose).toBe(false);
		});

		it("keeps the popup mounted when the app's binding closes it later", () => {
			const { props, store, closes } = setupLate({ open: true }, (open) => open);
			store.setOpen(false, details(REASONS.escapeKey));
			flushSync();
			expect(store.open).toBe(true);

			closes[0].preventUnmountOnClose();
			props.open = false;
			flushSync();

			expect(store.preventUnmountingOnClose).toBe(true);
			expect(store.awaitingUnmount).toBe(false);
		});

		it("still applies from an earlier close when the binding keeps the popup open through a later one", () => {
			const { props, store, closes } = setupLate({ open: true }, (open) => open);
			store.setOpen(false, details(REASONS.escapeKey));
			store.setOpen(false, details(REASONS.outsidePress));
			flushSync();
			expect(closes).toHaveLength(2);

			closes[0].preventUnmountOnClose();
			props.open = false;
			flushSync();

			expect(store.preventUnmountingOnClose).toBe(true);
		});

		it("is ignored once the app's binding opened the popup again", () => {
			const { props, store, closes } = setupLate({ open: true }, (open) => open);
			store.setOpen(false, details(REASONS.escapeKey));
			props.open = false;
			flushSync();
			props.open = true;
			flushSync();

			closes[0].preventUnmountOnClose();

			expect(store.preventUnmountingOnClose).toBe(false);
		});
	});
});
