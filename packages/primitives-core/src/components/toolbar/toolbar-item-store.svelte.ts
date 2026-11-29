import { CollectionItem } from "../../foundation/collection/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { ToolbarGroupStore } from "./toolbar-group-store.svelte.js";
import type { ToolbarStore } from "./toolbar-store.svelte.js";
import type { ToolbarButtonState, ToolbarRootItemMetadata } from "./toolbar-types.js";

/** The props of a toolbar item that can be disabled (Toolbar.Button, Toolbar.Input). */
export interface ToolbarItemStoreProps {
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the item stays focusable while disabled. @default true */
	readonly focusableWhenDisabled: boolean | undefined;
}

/** What a toolbar item is given once, when it is built. */
export interface ToolbarItemStoreDeps<T extends PlatformTypes> {
	/** The toolbar the item belongs to. */
	readonly root: ToolbarStore<T>;
	/** The toolbar group the item sits in, or `null`. */
	readonly group: ToolbarGroupStore<T> | null;
}

/**
 * A Toolbar.Button's or Toolbar.Input's state: disabled with its toolbar, its group or on its own,
 * and focusable when disabled unless it opts out. Its metadata tells the toolbar whether
 * navigation skips it.
 */
export class ToolbarItemStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ToolbarItemStoreProps;
	readonly #root: ToolbarStore<T>;
	readonly #group: ToolbarGroupStore<T> | null;

	// 2. Owned objects
	/** The item's place in the toolbar's roving tab stop. */
	readonly entry: CollectionItem<T, ToolbarRootItemMetadata>;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the item ignores user interaction: its toolbar's, its group's or its own. */
	readonly disabled: boolean = $derived.by(
		() =>
			this.#root.disabled || (this.#group?.disabled ?? false) || (this.#props().disabled ?? false),
	);
	/** Whether the item stays focusable while disabled. */
	readonly focusableWhenDisabled: boolean = $derived.by(
		() => this.#props().focusableWhenDisabled ?? true,
	);
	/** What the item registers with the toolbar. */
	readonly metadata: ToolbarRootItemMetadata = $derived.by(() => ({
		disabled: this.disabled,
		focusableWhenDisabled: this.focusableWhenDisabled,
	}));
	/** Toolbar.Button's and Toolbar.Input's state. */
	readonly state: ToolbarButtonState = $derived.by(() => ({
		disabled: this.disabled,
		orientation: this.#root.orientation,
		focusable: this.focusableWhenDisabled,
	}));

	/** Pure: reads no context. It takes its place in the toolbar in render order. */
	constructor(props: () => ToolbarItemStoreProps, deps: ToolbarItemStoreDeps<T>) {
		this.#props = props;
		this.#root = deps.root;
		this.#group = deps.group;
		this.entry = new CollectionItem<T, ToolbarRootItemMetadata>(
			() => ({ metadata: this.metadata }),
			{ collection: deps.root.roving.collection },
		);
	}
}

/** A link's registration: links can't be disabled, so navigation never skips one. */
export const TOOLBAR_LINK_METADATA: ToolbarRootItemMetadata = Object.freeze({
	disabled: false,
	focusableWhenDisabled: true,
});
