// SelectStore's highlight as the app hears of it: each highlighted item reported to
// `onItemHighlighted` with the key, the pointer or nothing behind it, and the close's once unmounted.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { keyInput } from "../../kit/kit-list.js";
import { createSelect, type SelectProps } from "../../kit/kit-select.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

/** The store as Select.Root builds it, connected, with the items `a`, `b` and `c`. */
function setup(initial: Partial<SelectProps> = {}) {
	const select = createSelect(initial);
	select.addItems(["a", "b", "c"]);
	return select;
}

type Select = ReturnType<typeof setup>["store"];

/** Opens the select by a mouse press on its trigger. */
function open(store: Select) {
	store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { eventType: "mousedown" });
	flushSync();
}

/** Closes the select by a press on its trigger, then ends its exit as the platform does. */
function close(store: Select) {
	store.popup.setOpen(false, changeDetails(REASONS.triggerPress));
	flushSync();
	store.popup.unmount();
	flushSync();
}

describe("SelectStore", () => {
	describe("onItemHighlighted", () => {
		it("reports each highlighted item to onItemHighlighted with the input behind it", () => {
			const onItemHighlighted = vi.fn();
			const { store } = setup({ onItemHighlighted });
			open(store);
			store.navigate(0, undefined, undefined);
			flushSync();
			store.navigate(1, "keyboard", event("keydown"));
			flushSync();
			store.typeaheadKeyDown(keyInput("c"), event("keydown"));
			flushSync();
			store.navigate(null, "pointer", event("pointerleave"));
			flushSync();
			close(store);

			expect(
				onItemHighlighted.mock.calls.map(([value, { reason, index }]) => [value, reason, index]),
			).toEqual([
				["a", REASONS.none, 0],
				["b", REASONS.keyboard, 1],
				["c", REASONS.keyboard, 2],
				[undefined, REASONS.pointer, -1],
			]);
		});

		it("reports the highlight a close clears once the popup unmounts", () => {
			const onItemHighlighted = vi.fn();
			const { store } = setup({ onItemHighlighted });
			open(store);
			store.navigate(1, "keyboard", event("keydown"));
			flushSync();
			store.popup.setOpen(false, changeDetails(REASONS.escapeKey));
			store.navigate(null, undefined, undefined);
			flushSync();
			expect(onItemHighlighted).toHaveBeenCalledTimes(1);

			store.popup.unmount();
			flushSync();

			expect(onItemHighlighted).toHaveBeenLastCalledWith(
				undefined,
				expect.objectContaining({ reason: REASONS.none, index: -1 }),
			);
		});
	});
});
