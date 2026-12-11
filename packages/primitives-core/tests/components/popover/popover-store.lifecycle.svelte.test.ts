// PopoverStore over an opening's life: a Backdrop that starts open runs no entry phase, and
// `unmount()` right after the app's close forgets the trigger.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { track } from "../../kit/kit-effects.svelte.js";
import { createPopover } from "../../kit/kit-popover.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";

describe("Popover.Backdrop", () => {
	it.each([false, true])(
		"does not start an entry phase when initially open (controlled=%s)",
		(controlled) => {
			const { store, scheduler } = createPopover(
				controlled ? { open: true } : { defaultOpen: true },
			);
			const statuses = track(() => store.backdropState.transitionStatus);
			scheduler.runFrames();
			flushSync();

			expect(new Set(statuses.runs)).toEqual(new Set([undefined]));
		},
	);
});

describe("Popover.Root after a close", () => {
	it("forgets the trigger when `unmount` is called right after the app closes it", () => {
		const { props, store } = createPopover({ open: false });
		const trigger = element("t1");
		store.popup.registerTrigger("t1", trigger, {
			payload: undefined,
			disabled: false,
			openOnHover: false,
			closeDelay: 0,
		});
		store.popup.registerTrigger("t2", element("t2"), {
			payload: undefined,
			disabled: false,
			openOnHover: false,
			closeDelay: 0,
		});
		store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click", trigger), {
			eventType: "click",
		});
		flushSync();
		expect(store.popup.isOpenedBy("t1")).toBe(true);

		props.open = false;
		flushSync();
		store.popup.unmount();
		props.open = true;
		flushSync();

		expect(store.popup.open).toBe(true);
		expect(store.popup.isOpenedBy("t1")).toBe(false);
	});
});
