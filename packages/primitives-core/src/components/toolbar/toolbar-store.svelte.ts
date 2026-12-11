import { RovingFocus } from "../../foundation/composite/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { getSkippedIndices } from "./toolbar-rules.js";
import type {
	ToolbarLinkState,
	ToolbarRootItemMetadata,
	ToolbarRootOrientation,
	ToolbarRootState,
	ToolbarStoreProps,
	ToolbarStoreDeps,
} from "./toolbar-types.js";

/**
 * A toolbar's state: its disabled state and orientation, which its parts share, and the roving
 * tab stop between its items. Navigation skips an item disabled and not focusable when disabled,
 * as its metadata says; other disabled items stay reachable.
 */
export class ToolbarStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ToolbarStoreProps;

	// 2. Owned objects
	/** The roving tab stop between the items, which register with its collection. */
	readonly roving: RovingFocus<T, ToolbarRootItemMetadata>;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor.
	/** Whether the toolbar's items ignore user interaction. */
	readonly disabled: boolean = $derived.by(() => this.#props().disabled ?? false);
	/** The axis the arrow keys move along. */
	readonly orientation: ToolbarRootOrientation = $derived.by(
		() => this.#props().orientation ?? "horizontal",
	);
	/** Toolbar.Root's state. */
	readonly state: ToolbarRootState = $derived.by(() => ({
		disabled: this.disabled,
		orientation: this.orientation,
	}));
	/** Toolbar.Link's state. */
	readonly linkState: ToolbarLinkState = $derived.by(() => ({ orientation: this.orientation }));
	/** The indices navigation skips: items disabled and not focusable when disabled. */
	readonly disabledIndices: readonly number[] = $derived.by(() =>
		getSkippedIndices(this.roving.collection.entries),
	);

	/** Pure: reads no context. */
	constructor(props: () => ToolbarStoreProps, deps: ToolbarStoreDeps<T>) {
		this.#props = props;
		// A getter: the roving tab stop's props are read after `roving` is assigned.
		const skipped = (): readonly number[] => this.disabledIndices;
		this.roving = new RovingFocus<T, ToolbarRootItemMetadata>(
			() => ({
				rtl: props().direction === "rtl",
				disabled: false,
				orientation: this.orientation,
				loopFocus: props().loopFocus ?? true,
				get disabledIndices() {
					return skipped();
				},
			}),
			{ order: deps.order, modifierKeys: [] },
		);
	}
}
