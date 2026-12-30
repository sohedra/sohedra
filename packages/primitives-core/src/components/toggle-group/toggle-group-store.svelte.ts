import {
	type CompositeItemFacts,
	getSkippedIndices,
	RovingFocus,
} from "../../foundation/composite/index.js";
import {
	Controllable,
	type Orientation,
	type PlatformTypes,
} from "../../foundation/kernel/index.js";
import { getNextGroupValue } from "./toggle-group-rules.js";
import type {
	ToggleGroupChangeEventDetails,
	ToggleGroupState,
	ToggleGroupStoreProps,
	ToggleGroupToolbarView,
	ToggleGroupStoreDeps,
} from "./toggle-group-types.js";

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
	readonly roving: RovingFocus<T, CompositeItemFacts> | null;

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
	/** The indices of the disabled toggles, which can't hold the tab stop. */
	readonly #disabledIndices: readonly number[] = $derived.by(() =>
		this.roving ? getSkippedIndices(this.roving.collection.entries) : [],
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
		// A getter: the roving tab stop's props are read after `roving` is assigned.
		const disabledIndices = (): readonly number[] => this.#disabledIndices;
		this.roving = deps.toolbar
			? null
			: new RovingFocus<T, CompositeItemFacts>(
					() => ({
						rtl: props().rtl,
						disabled: false,
						orientation: props().orientation ?? "horizontal",
						loopFocus: props().loopFocus ?? true,
						homeAndEnd: true,
						get disabledIndices() {
							return disabledIndices();
						},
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
