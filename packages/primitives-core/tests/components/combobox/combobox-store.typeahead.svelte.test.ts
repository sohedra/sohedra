// ComboboxStore's closed-trigger typeahead: typing on a closed single combobox selects the item
// whose label it matches, from `items` or the mounted items, and the typing session's end.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createAutocomplete, createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { keyInput } from "../../kit/kit-list.js";
import { event } from "../../kit/kit-stand-ins.js";

const fruits = ["Apple", "Apricot", "Banana", "Cherry"];

/** Types `keys` on the trigger, one key-down each; returns whether each key was stopped. */
function type(store: ReturnType<typeof createCombobox>["store"], keys: string) {
	const stopped = keys
		.split("")
		.map((key) => store.typeaheadKeyDown(keyInput(key), event("keydown")));
	flushSync();
	return stopped;
}

describe("ComboboxStore", () => {
	describe("closed-trigger typeahead", () => {
		it("selects the first item whose label starts with the typed text", () => {
			const onValueChange = vi.fn();
			const { store } = createCombobox({ items: fruits, onValueChange });
			type(store, "b");
			expect(store.value).toBe("Banana");
			expect(onValueChange).toHaveBeenCalledWith(
				"Banana",
				expect.objectContaining({ reason: REASONS.none }),
			);
		});

		it("narrows the match as the user keeps typing, and cycles a repeated letter", () => {
			const { store } = createCombobox({ items: fruits });
			type(store, "apr");
			expect(store.value).toBe("Apricot");
			const { store: cycling } = createCombobox({ items: fruits, defaultValue: "Apple" });
			type(cycling, "a");
			expect(cycling.value).toBe("Apricot");
		});

		it("starts a new search once the typing session times out", () => {
			const { store, platform } = createCombobox({ items: fruits });
			type(store, "c");
			expect(store.value).toBe("Cherry");
			platform.scheduler.advance(1000);
			type(store, "b");
			expect(store.value).toBe("Banana");
		});

		it("labels object items with itemToStringLabel", () => {
			const countries = [
				{ code: "ca", name: "Canada" },
				{ code: "de", name: "Germany" },
			];
			const { store } = createCombobox({
				items: countries,
				itemToStringLabel: (item: { name: string }) => item.name,
			});
			type(store, "g");
			expect(store.value).toEqual(countries[1]);
		});

		it("does nothing while open, read-only, disabled, multiple, or in an autocomplete", () => {
			const open = createCombobox({ items: fruits });
			open.store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
			flushSync();
			expect(type(open.store, "b")).toEqual([false]);
			expect(open.store.value).toBe(null);

			for (const props of [{ readOnly: true }, { disabled: true }, { multiple: true }]) {
				const { store } = createCombobox({ items: fruits, ...props });
				expect(type(store, "b")).toEqual([false]);
				expect(store.hasSelectedValue).toBe(false);
			}

			const autocomplete = createAutocomplete({ items: fruits });
			expect(autocomplete.store.typeaheadKeyDown(keyInput("b"), event("keydown"))).toBe(false);
			expect(autocomplete.store.inputValue).toBe("");
		});

		it("lets keys with a modifier through without selecting", () => {
			const { store } = createCombobox({ items: fruits });
			expect(store.typeaheadKeyDown(keyInput("b", { ctrlKey: true }), event("keydown"))).toBe(
				false,
			);
			expect(store.value).toBe(null);
		});

		it("ends the typing session when focus leaves the trigger and the popup", () => {
			const { store } = createCombobox({ items: fruits });
			type(store, "a");
			expect(store.value).toBe("Apple");
			store.typeaheadFocusOut(false);
			type(store, "p");
			// A new session: "p" matches no label.
			expect(store.value).toBe("Apple");
			type(store, "r");
			expect(store.value).toBe("Apple");
		});
	});
});
