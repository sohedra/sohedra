import { ComboboxRootContext } from "./combobox-context.js";

/**
 * The filtered items of the enclosing root (`Combobox.useFilteredItems`), as `current`: a call
 * can't return a value that follows the root, so the getter reads it. Call while a component
 * inside the root initialises.
 */
export function useComboboxFilteredItems<Item = unknown>(): { readonly current: Item[] } {
	const combobox = ComboboxRootContext.get("Combobox.useFilteredItems");
	return {
		get current() {
			// Boundary: the root's items are typed by the app, which names `Item` here.
			return combobox.items.filteredItems as Item[];
		},
	};
}
