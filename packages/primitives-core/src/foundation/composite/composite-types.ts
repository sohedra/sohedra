import type { DisabledIndices } from "../collection/index.js";
import type { Orientation, TextDirection, PlatformTypes, OrderService } from "../kernel/index.js";

/** The axes a roving tab stop's arrows move along: one, or both. */
export type RovingOrientation = Orientation | "both";

/** A modifier key a roving tab stop may allow. */
export type ModifierKey = "Shift" | "Control" | "Alt" | "Meta";

/**
 * The text field a key comes from, when it is one (web: an enabled `<input>` with a caret, or a
 * `<textarea>`): the caret decides whether an arrow moves it or leaves the field.
 */
export interface CaretPosition {
	/** Where the selection starts, `null` for a field without one. */
	readonly selectionStart: number | null;
	/** Where the selection ends. */
	readonly selectionEnd: number | null;
	/** The length of the field's value. */
	readonly length: number;
	/**
	 * The field's own text direction, which can differ from the group's (a left-to-right email
	 * field in a right-to-left group). `null` when the field resolves its direction per paragraph,
	 * or unset: the group's then counts.
	 */
	readonly direction?: TextDirection | null | undefined;
}

/** What the platform knows about a key on a roving tab stop, passed with it. */
export interface RovingKeyFacts {
	/** The text field the key comes from, or `null` when it doesn't come from one. */
	readonly textInput: CaretPosition | null;
}

/** What a roving tab stop's step reads besides the key. */
export interface RovingStepOptions {
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: boolean;
	/** The modifier keys that don't stop the step while held. */
	readonly modifierKeys: readonly ModifierKey[];
	/** The axes the arrows move along. @default "both" */
	readonly orientation?: RovingOrientation | undefined;
	/** Whether the arrows wrap around the ends. @default true */
	readonly loopFocus?: boolean | undefined;
	/** Whether Home and End move to the first and last item. @default false */
	readonly homeAndEnd?: boolean | undefined;
	/**
	 * The indices the step skips, decided by the component. Given one, items disabled only through
	 * `aria-disabled` stay reachable.
	 */
	readonly disabledIndices?: DisabledIndices | undefined;
}

/** What a roving tab stop reads, from its props function. */
export interface RovingFocusProps {
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: boolean;
	/** Whether the whole group is disabled: no item holds a tab stop. */
	readonly disabled: boolean;
	/** The axes the arrows move along. @default "both" */
	readonly orientation?: RovingOrientation | undefined;
	/** Whether the arrows wrap around the ends. @default true */
	readonly loopFocus?: boolean | undefined;
	/** Whether Home and End move to the first and last item. @default false */
	readonly homeAndEnd?: boolean | undefined;
	/**
	 * The indices navigation skips, decided by the component (Toolbar's items disabled and not
	 * focusable when disabled). Given one, items disabled only through `aria-disabled` stay reachable.
	 */
	readonly disabledIndices?: readonly number[] | undefined;
	/** Whether moving the pointer over an item focuses it (a menubar with a menu open). @default false */
	readonly highlightItemOnHover?: boolean | undefined;
}

/** What a roving tab stop is given once. */
export interface RovingFocusDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
	/** The modifier keys that don't stop the arrows while held. */
	readonly modifierKeys: readonly ModifierKey[];
}

/**
 * What an item of a composite widget registers (a toolbar's items, a group's toggles, a navigation
 * menu's links, which register none): a disabled item stays reachable only if focusable.
 */
export interface CompositeItemFacts {
	/** Whether the item is disabled. */
	readonly disabled: boolean;
	/** Whether the item stays focusable while disabled. */
	readonly focusableWhenDisabled: boolean;
}

/** What a roving tab stop tells the platform. */
export type RovingFocusEvents = {
	/** Bring the item at this index into view: the active item, once the first items seed from it. */
	readonly reveal: number;
};
