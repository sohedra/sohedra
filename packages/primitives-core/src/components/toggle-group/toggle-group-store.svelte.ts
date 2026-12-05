import { type CompositeItemMetadata, RovingFocus } from "../../foundation/composite/index.js";
import {
	type Bound,
	Controllable,
	type Orientation,
	type OrderService,
	type PlatformTypes,
	type TextDirection,
} from "../../foundation/kernel/index.js";
import { getNextGroupValue } from "./toggle-group-rules.js";
import type { ToggleGroupChangeEventDetails, ToggleGroupState } from "./toggle-group-types.js";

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

/**
 * A toggle group's state: the values of its pressed toggles and whether one or several can be
 * pressed. Outside a toolbar the group is a roving tab stop between its toggles (with Home and
 * End); inside one its toggles are the toolbar's items and `roving` is `null`.
 */
export class ToggleGroupStore<
	T extends PlatformTypes = PlatformTypes,
	Value extends string = string,
> {
	// 1. Inputs
	readonly #props: () => ToggleGroupStoreProps<T, Value>;
	readonly #toolbar: ToggleGroupToolbarView | null;
	readonly #toolbarGroup: ToggleGroupToolbarView | null;
	/** Whether the parent gave a `value` at init, before the default is written to its binding. */
	readonly #valueGiven: boolean;

	// 2. Owned objects
	/** The pressed values: the `value` binding when controlled, else the store's own. */
	readonly #value: Controllable<readonly Value[]>;
	/** The roving tab stop between the toggles, or `null` inside a toolbar, which owns it. */
	readonly roving: RovingFocus<T, CompositeItemMetadata> | null;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the group ignores user interaction: its own prop, its toolbar's or its toolbar group's. */
	readonly disabled: boolean = $derived.by(
		() =>
			(this.#toolbar?.disabled ?? false) ||
			(this.#toolbarGroup?.disabled ?? false) ||
			(this.#props().disabled ?? false),
	);
	/** Whether several toggles can be pressed at once. */
	readonly multiple: boolean = $derived.by(() => this.#props().multiple ?? false);
	/** The axis the arrow keys move along. */
	readonly orientation: Orientation = $derived.by(() => this.#props().orientation ?? "horizontal");
	/**
	 * Whether `value` or `defaultValue` was given: a toggle without its own value then warns. A
	 * `value` counts when the parent gave it at init, not the default written to an unset binding.
	 */
	readonly isValueInitialized: boolean = $derived.by(
		() => this.#valueGiven || this.#props().defaultValue !== undefined,
	);
	/** ToggleGroup's state. */
	readonly state: ToggleGroupState = $derived.by(() => ({
		disabled: this.disabled,
		multiple: this.multiple,
		orientation: this.orientation,
	}));

	/** Pure: reads no context. Builds its roving tab stop outside a toolbar. */
	constructor(props: () => ToggleGroupStoreProps<T, Value>, deps: ToggleGroupStoreDeps<T, Value>) {
		this.#props = props;
		this.#toolbar = deps.toolbar;
		this.#toolbarGroup = deps.toolbarGroup;
		this.#valueGiven = deps.value.value !== undefined;
		// The store's own empty default, one array so the default reads the same every time; an
		// unset binding is written with it and may mutate it, so it isn't frozen.
		const empty: Value[] = [];
		this.#value = new Controllable<readonly Value[]>({
			source: deps.value,
			default: () => props().defaultValue ?? empty,
			name: "ToggleGroup",
			state: "value",
		});
		this.roving = deps.toolbar
			? null
			: new RovingFocus<T, CompositeItemMetadata>(
					() => ({
						rtl: props().direction === "rtl",
						disabled: false,
						orientation: props().orientation ?? "horizontal",
						loopFocus: props().loopFocus ?? true,
						homeAndEnd: true,
					}),
					{ order: deps.order, modifierKeys: [] },
				);
	}

	/** The values of the pressed toggles. */
	get value(): readonly Value[] {
		return this.#value.current;
	}

	/** Whether the toggle with `value` is pressed. */
	isPressed = (value: string): boolean => this.value.indexOf(value as Value) > -1;

	// 4. Intents
	/**
	 * The toggle with `value` asks to become pressed or not: the next value replaces the pressed
	 * one, or adds or removes `value` when `multiple`. Calls `onValueChange` first; returns `false`
	 * when it canceled (the toggle shares `details`, so it stays as it was) or the binding declined.
	 */
	setGroupValue = (
		value: string,
		nextPressed: boolean,
		details: ToggleGroupChangeEventDetails<T>,
	): boolean => {
		const next = getNextGroupValue(this.value, value as Value, nextPressed, this.multiple);
		const onValueChange = this.#props().onValueChange;
		// The callback receives the array the store writes, which it may keep and mutate.
		return this.#value.set(
			next,
			details,
			onValueChange && ((_value, eventDetails) => onValueChange(next, eventDetails)),
		);
	};

	// 5. Lifetime
	/** The value's development warnings. Called once by ToggleGroup. */
	connect(): void {
		this.#value.connect();
	}
}
