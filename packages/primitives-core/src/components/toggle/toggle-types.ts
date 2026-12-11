import type { RovingFocus, CompositeItemFacts } from "../../foundation/composite/index.js";
import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	Bound,
} from "../../foundation/kernel/index.js";

/** The state of Toggle, which its `render` snippet, `class` and `style` receive. */
export interface ToggleState {
	/** Whether the toggle should ignore user interaction. */
	disabled: boolean;
	/** Whether the toggle is currently pressed. */
	pressed: boolean;
}

/** Why the toggle's pressed state changed. */
export type ToggleChangeEventReason = typeof REASONS.none;
export type ToggleChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	ToggleChangeEventReason | T["reasons"],
	{},
	T
>;

/**
 * What a toggle registers as a roving item: a toolbar leaves an item out of its navigation when
 * it is disabled and not focusable when disabled.
 */
export interface ToggleItemFacts {
	/** Whether the toggle is disabled. */
	readonly disabled: boolean;
	/** Whether the toggle stays focusable while disabled: never, as it is natively disabled. */
	readonly focusableWhenDisabled: boolean;
}

/** The Toggle props the store reads. */
export interface ToggleStoreProps<T extends PlatformTypes> {
	/** Whether the toggle is initially pressed. */
	readonly defaultPressed: boolean | undefined;
	/** Called with a proposed pressed state, before it is written. */
	readonly onPressedChange:
		| ((pressed: boolean, details: ToggleChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the toggle ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The `value` prop: identifies the toggle in a group. */
	readonly value: string | undefined;
}

/**
 * The toggle group a toggle reads: whether it is disabled, whether it holds the toggle's value, the
 * press it hands to the group, and whether the group was given a value. ToggleGroupStore has these.
 */
export interface ToggleGroupView<T extends PlatformTypes> {
	/** Whether the group ignores user interaction. */
	readonly disabled: boolean;
	/** Whether `value` or `defaultValue` was given to the group. */
	readonly isValueInitialized: boolean;
	/** Whether the toggle with `value` is pressed. */
	isPressed(value: string): boolean;
	/**
	 * The toggle with `value` asks to become pressed or not. Returns `false` when the group's
	 * callback canceled or the binding declined.
	 */
	setGroupValue(value: string, pressed: boolean, details: ToggleChangeEventDetails<T>): boolean;
}

/** What a toggle is given once, when it is built. */
export interface ToggleStoreDeps<T extends PlatformTypes> {
	/** The `pressed` binding. */
	readonly pressed: Bound<boolean | undefined>;
	/** The enclosing ToggleGroup, or `null`. */
	readonly group: ToggleGroupView<T> | null;
	/**
	 * The roving tab stop a toggle in a group is an item of (the group's, or its toolbar's), or
	 * `null`.
	 */
	readonly roving: RovingFocus<T, CompositeItemFacts> | null;
	/** The value of a toggle without one (or with `""`) in a group: a generated id. */
	readonly fallbackValue: string;
}
