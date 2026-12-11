import type {
	ChangeEventDetails,
	Orientation,
	PlatformTypes,
	REASONS,
	TextDirection,
	Bound,
	OrderService,
} from "../../foundation/kernel/index.js";

/** The state of ToggleGroup, which its `render` snippet, `class` and `style` receive. */
export interface ToggleGroupState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/**
	 * When `false` only one item in the group can be pressed. If any item in the group becomes
	 * pressed, the others will become unpressed. When `true` multiple items can be pressed.
	 */
	multiple: boolean;
	/** The orientation of the toggle group. */
	orientation: Orientation;
}

/** Why the group's value changed. */
export type ToggleGroupChangeEventReason = typeof REASONS.none;
export type ToggleGroupChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	ToggleGroupChangeEventReason | T["reasons"],
	{},
	T
>;

/** The ToggleGroup props the store reads. */
export interface ToggleGroupStoreProps<T extends PlatformTypes, Value extends string> {
	/** The values of the toggles initially pressed. */
	readonly defaultValue: readonly Value[] | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: Value[], details: ToggleGroupChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the group's toggles ignore user interaction. */
	readonly disabled: boolean | undefined;
	/** The axis the arrow keys move along. */
	readonly orientation: Orientation | undefined;
	/** Whether the arrow keys wrap around the ends. */
	readonly loopFocus: boolean | undefined;
	/** Whether several toggles can be pressed at once. */
	readonly multiple: boolean | undefined;
	/** The text direction: Left and Right swap in `rtl`. */
	readonly direction: TextDirection;
}

/**
 * A toolbar or toolbar group a group renders in: the group's toggles join the toolbar's roving tab
 * stop, and are disabled with either.
 */
export interface ToggleGroupToolbarView {
	/** Whether the toolbar, or the toolbar group, is disabled. */
	readonly disabled: boolean;
}

/** What a toggle group is given once, when it is built. */
export interface ToggleGroupStoreDeps<T extends PlatformTypes, Value extends string> {
	/** The `value` binding. */
	readonly value: Bound<readonly Value[] | undefined>;
	/** The enclosing toolbar, or `null`. */
	readonly toolbar: ToggleGroupToolbarView | null;
	/** The toolbar group the toggle group sits in, or `null`. */
	readonly toolbarGroup: ToggleGroupToolbarView | null;
	/** The platform's document order, which sorts the toggles. */
	readonly order: OrderService<T>;
}
