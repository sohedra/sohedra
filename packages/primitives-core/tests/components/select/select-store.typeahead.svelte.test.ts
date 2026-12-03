// SelectStore's typeahead: typing highlights an item while open and selects it while closed, when
// it is off, which items it matches, and when a typing session ends.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { keyInput } from "../../kit/kit-list.js";
import { createSelect, type SelectProps } from "../../kit/kit-select.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

const keydown = event("keydown");

/** The store as Select.Root builds it, connected, with fruit items; `type` types characters. */
function setup(initial: Partial<SelectProps> = {}) {
	const onValueChange = vi.fn();
	const select = createSelect({ onValueChange, ...initial });
	const items = select.addItems([
		{ value: "apple", label: "Apple" },
		{ value: "banana", label: "Banana" },
		{ value: "blueberry", label: "Blueberry", hidden: true },
		{ value: "cherry", label: "Cherry", disabled: true },
	]);
	const type = (key: string) => select.store.typeaheadKeyDown(keyInput(key), keydown);
	return { ...select, items, onValueChange, type };
}

describe("SelectStore", () => {
	describe("typeahead", () => {
		it("highlights the matching item while open, and stops the key", () => {
			const { store, type, onValueChange } = setup({ defaultOpen: true });
			expect(type("b")).toBe(true);
			expect(store.activeIndex).toBe(1);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("selects the matching item while closed, and leaves the key", () => {
			const { store, type, onValueChange } = setup();
			expect(type("b")).toBe(false);
			expect(store.selection.current).toBe("banana");
			expect(onValueChange).toHaveBeenCalledWith(
				"banana",
				expect.objectContaining({ reason: REASONS.none, event: keydown }),
			);
			expect(store.popup.open).toBe(false);
		});

		it("matches a closed select's hidden items, which its force-mounted list holds", () => {
			const { store, type } = setup({ defaultValue: "banana" });
			type("b");
			expect(store.selection.current).toBe("blueberry");
		});

		it("skips the items disabled by attribute", () => {
			const { store, type } = setup({ defaultOpen: true });
			type("c");
			expect(store.activeIndex).toBe(null);
		});

		it("is off while disabled", () => {
			const { store, type } = setup({ disabled: true, defaultOpen: true });
			expect(store.typeaheadEnabled).toBe(false);
			expect(type("b")).toBe(false);
			expect(store.activeIndex).toBe(null);
		});

		it.each([["readOnly"], ["multiple"]] as const)(
			"is off while closed and %s, and highlights once open",
			(key) => {
				const { store, props, type, onValueChange } = setup({ [key]: true });
				expect(store.typeaheadEnabled).toBe(false);
				expect(type("b")).toBe(false);
				expect(onValueChange).not.toHaveBeenCalled();
				store.popup.setOpen(true, changeDetails(REASONS.triggerPress), { eventType: "click" });
				flushSync();
				expect(props.open).toBe(true);
				expect(store.typeaheadEnabled).toBe(true);
				type("b");
				expect(store.activeIndex).toBe(1);
			},
		);

		describe("the session", () => {
			it("is in progress while typing, so a Space types instead of pressing", () => {
				const { store, type, scheduler } = setup({ defaultOpen: true });
				type("b");
				expect(store.typing).toBe(true);
				expect(type(" ")).toBe(true);
				scheduler.advance(750);
				expect(store.typing).toBe(false);
			});

			it("ends when the popup closes with nothing selected", () => {
				const { store, type } = setup({ defaultOpen: true });
				type("a");
				expect(store.typing).toBe(true);
				store.popup.setOpen(false, changeDetails(REASONS.escapeKey));
				flushSync();
				expect(store.typing).toBe(false);
			});

			it("survives focus moving into the popup, and ends when focus leaves the select", () => {
				const { store, type } = setup({ defaultOpen: true });
				type("b");
				store.typeaheadFocusOut(true);
				expect(store.typing).toBe(true);
				store.typeaheadFocusOut(false);
				expect(store.typing).toBe(false);
			});

			it("never outlives the select", () => {
				const { type, scheduler, disconnect } = setup();
				type("b");
				expect(scheduler.pending.timeouts).toBe(1);
				disconnect();
				expect(scheduler.pending.timeouts).toBe(0);
			});
		});
	});
});
