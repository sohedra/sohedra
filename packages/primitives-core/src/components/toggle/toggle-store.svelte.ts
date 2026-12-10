import { DEV } from "esm-env";

import { CollectionItem } from "../../foundation/collection/index.js";
import type { CompositeItemMetadata, RovingFocus } from "../../foundation/composite/index.js";
import {
	type Bound,
	callUser,
	Controllable,
	error,
	type PlatformTypes,
	watch,
} from "../../foundation/kernel/index.js";
import type { ToggleChangeEventDetails, ToggleItemMetadata, ToggleState } from "./toggle-types.js";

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
	readonly roving: RovingFocus<T, CompositeItemMetadata> | null;
	/** The value of a toggle without one (or with `""`) in a group: a generated id. */
	readonly fallbackValue: string;
}

/**
 * A two-state button's pressed state. In a toggle group the group's value decides it and a press
 * asks the group to change; outside a group the toggle keeps it.
 */
export class ToggleStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ToggleStoreProps<T>;
	readonly #group: ToggleGroupView<T> | null;
	readonly #fallbackValue: string;

	// 2. Owned objects
	/** The pressed state outside a group: the `pressed` binding when controlled, else its own. */
	readonly #own: Controllable<boolean>;
	/** The toggle's place in its roving tab stop; `null` outside a group in one. */
	readonly entry: CollectionItem<T, CompositeItemMetadata> | null;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the toggle ignores user interaction: its own prop, or its group's. */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || (this.#group?.disabled ?? false),
	);
	/** The toggle's value in its group: its `value`, else the generated one. */
	readonly value: string = $derived.by(() => this.#props().value || this.#fallbackValue);
	/** Whether the toggle is pressed: the group's value decides it in a group. */
	readonly pressed: boolean = $derived.by(() =>
		this.#group ? this.#group.isPressed(this.value) : this.#own.current,
	);
	/** Toggle's state. */
	readonly state: ToggleState = $derived.by(() => ({
		disabled: this.disabled,
		pressed: this.pressed,
	}));
	/**
	 * What the toggle registers as a roving item: a disabled toggle is natively disabled and can't
	 * hold the tab stop, so a toolbar skips it.
	 */
	readonly metadata: ToggleItemMetadata = $derived.by(() => ({
		disabled: this.disabled,
		focusableWhenDisabled: false,
	}));

	/** Pure: reads no context. In a group inside a roving tab stop, it takes its place in render order. */
	constructor(props: () => ToggleStoreProps<T>, deps: ToggleStoreDeps<T>) {
		this.#props = props;
		this.#group = deps.group;
		this.#fallbackValue = deps.fallbackValue;
		this.#own = new Controllable<boolean>({
			source: deps.pressed,
			default: () => props().defaultPressed ?? false,
			name: "Toggle",
			state: "pressed",
		});
		this.entry =
			deps.group && deps.roving
				? new CollectionItem<T, CompositeItemMetadata>(() => ({ metadata: this.metadata }), {
						collection: deps.roving.collection,
					})
				: null;
	}

	/** The group the toggle is in, or `null`. */
	get group(): ToggleGroupView<T> | null {
		return this.#group;
	}

	// 4. Intents
	/**
	 * A press proposes the opposite state: `onPressedChange` first, then in a group the group's
	 * `onValueChange` with the same details, so canceling either keeps the toggle as it was. A
	 * disabled toggle refuses it. Returns `false` when refused, canceled or declined.
	 */
	toggle = (details: ToggleChangeEventDetails<T>): boolean => {
		if (this.disabled) {
			return false;
		}
		const group = this.#group;
		if (!group) {
			return this.#own.set(!this.pressed, details, this.#props().onPressedChange);
		}
		const next = !this.pressed;
		callUser(this.#props().onPressedChange, next, details);
		if (details.isCanceled) {
			return false;
		}
		return group.setGroupValue(this.value, next, details);
	};

	// 5. Lifetime
	/** The pressed state's warnings, and a toggle without a value in a group. Called once by Toggle. */
	connect(): void {
		this.#own.connect();
		const group = this.#group;
		if (!DEV || !group) {
			return;
		}
		// Warns once a group with values holds a toggle that has none of its own.
		watch([() => this.#props().value, () => group.isValueInitialized], ([value, initialized]) => {
			if (value === undefined && initialized) {
				error(
					"A `<Toggle>` component rendered in a `<ToggleGroup>` has no explicit `value` prop.",
					"This will cause issues between the Toggle Group and Toggle values.",
					"Provide the `<Toggle>` with a `value` prop matching the `<ToggleGroup>` values prop type.",
				);
			}
		});
	}
}
