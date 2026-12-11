import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { ToolbarStore } from "./toolbar-store.svelte.js";
import type {
	ToolbarGroupState,
	ToolbarGroupStoreProps,
	ToolbarGroupStoreDeps,
} from "./toolbar-types.js";

/** A toolbar group: disabled with its toolbar or on its own, and the items in it with it. */
export class ToolbarGroupStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ToolbarGroupStoreProps;
	readonly #root: ToolbarStore<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the group's items ignore user interaction: its toolbar's or its own. */
	readonly disabled: boolean = $derived.by(
		() => this.#root.disabled || (this.#props().disabled ?? false),
	);
	/** Toolbar.Group's state. */
	readonly state: ToolbarGroupState = $derived.by(() => ({
		disabled: this.disabled,
		orientation: this.#root.orientation,
	}));

	/** Pure: reads no context. */
	constructor(props: () => ToolbarGroupStoreProps, deps: ToolbarGroupStoreDeps<T>) {
		this.#props = props;
		this.#root = deps.root;
	}
}
