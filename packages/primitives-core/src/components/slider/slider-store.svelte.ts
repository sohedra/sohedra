import { OrderedItems } from "../../foundation/collection/index.js";
import {
	FieldControlLink,
	type FieldRootView,
	type FieldsetView,
	type FocusHolder,
	type LabelableView,
} from "../../foundation/form/index.js";
import {
	callUser,
	ClaimedValue,
	type ClaimSlot,
	Controllable,
	createChangeEventDetails,
	createGenericEventDetails,
	FocusLeave,
	keepShallowEqual,
	type NumberFormatOptions,
	type Orientation,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	UserChanges,
	warn,
	watch,
} from "../../foundation/kernel/index.js";
import { formatNumber } from "../../foundation/number/index.js";
import { SliderDrag } from "./slider-drag.svelte.js";
import {
	areValuesEqual,
	getKeyboardValue,
	getSliderValue,
	toSliderValues,
	validateMinimumDistance,
} from "./slider-rules.js";
import type {
	SliderRootChangeEventDetails,
	SliderRootChangeEventReason,
	SliderRootState,
	SliderThumbCollisionBehavior,
	SliderThumbFacts,
	SliderValue,
	SliderStoreProps,
	SliderStoreDeps,
} from "./slider-types.js";

/**
 * A slider's values, active thumb and press, its values as text, the layout its parts report, and
 * the slider as its field's control.
 */
export class SliderStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SliderStoreProps<T>;
	readonly #field: FieldRootView<T>;
	readonly #fieldset: FieldsetView;
	readonly #formEvent: SliderStoreDeps<T>["formEvent"];
	/** The labelable the slider is in. */
	readonly labelable: LabelableView;
	/** The platform: its document order sorts the thumbs, its locale service formats the values. */
	readonly platform: Pick<Platform<T>, "order" | "focus" | "scheduler" | "locale">;

	// 2. Owned objects
	/**
	 * The user's accepted changes (a key, a press, a drag) and their commits (a key, the end of a
	 * press or drag): the input of each thumb one moved announces it, as a native range input does.
	 * A change made on the input itself is announced by the input.
	 */
	readonly userChanges = new UserChanges({ commits: true });
	/** The value as given (unsorted, unclamped): the `value` binding, else the store's own. */
	readonly #value: Controllable<SliderValue>;
	/** The id of the Slider.Label naming the slider: linked once the label mounts, never before. */
	readonly #labelId = new ClaimedValue<string>();
	/** Where Slider.Label claims its id: for the slider and for the labelable it is in. */
	readonly labelClaim: ClaimSlot<string>;
	/** The thumbs, in document order. */
	readonly thumbs: OrderedItems<T, SliderThumbFacts>;
	readonly #leave: FocusLeave<T>;
	/** The pointer press in progress on the control. */
	readonly drag: SliderDrag<T>;
	/** The slider as its field sees it. */
	readonly link: FieldControlLink<T>;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor.
	#active: number = $derived.by(() => {
		// Read so that no thumb is active again whenever `disabled` changes; `setActive` writes it.
		void this.disabled;
		return -1;
	});
	#lastUsed = $state(-1);
	#control: T["element"] | null = $state.raw(null);
	#indicatorPosition: readonly (number | undefined)[] = $state.raw([undefined, undefined]);
	// Nothing renders this: the reason of the last applied change (a press's commit reports it).
	#lastChangeReason: SliderRootChangeEventReason = REASONS.none;

	/** Whether the slider ignores user interaction: its own prop, its field's or its fieldset's. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || this.#fieldset.disabled || (this.#props().disabled ?? false),
	);
	/** The lowest value. */
	readonly min: number = $derived.by(() => this.#props().min ?? 0);
	/** The highest value. */
	readonly max: number = $derived.by(() => this.#props().max ?? 100);
	/** The amount a key or the pointer steps by. */
	readonly step: number = $derived.by(() => this.#props().step ?? 1);
	/** The amount Page Up, Page Down and Shift with an arrow step by. */
	readonly largeStep: number = $derived.by(() => this.#props().largeStep ?? 10);
	/** The steps a range keeps between neighbouring thumbs. */
	readonly minStepsBetweenValues: number = $derived.by(
		() => this.#props().minStepsBetweenValues ?? 0,
	);
	/** The slider's axis. */
	readonly orientation: Orientation = $derived.by(() => this.#props().orientation ?? "horizontal");
	/** Whether the slider runs from bottom to top. */
	readonly vertical: boolean = $derived(this.orientation === "vertical");
	/** Whether a horizontal slider runs from right to left. */
	readonly rtl: boolean = $derived.by(() => this.#props().rtl);
	/** What a dragged thumb does to its neighbours. */
	readonly thumbCollisionBehavior: SliderThumbCollisionBehavior = $derived.by(
		() => this.#props().thumbCollisionBehavior ?? "push",
	);
	/** Whether the thumbs stay inside the control at `min` and `max` (`thumbAlignment` edge). */
	readonly inset: boolean = $derived.by(
		() => (this.#props().thumbAlignment ?? "center") !== "center",
	);
	/** Whether inset thumbs are placed by a script before hydration (`thumbAlignment="edge"`). */
	readonly renderBeforeHydration: boolean = $derived.by(
		() => this.#props().thumbAlignment === "edge",
	);
	/** The submitted name: the Field's, else the slider's own. */
	readonly name: string | undefined = $derived.by(() => this.#field.name ?? this.#props().name);
	/** The id of the form the thumbs' inputs belong to, if not their ancestor. */
	readonly form: string | undefined = $derived.by(() => this.#props().form);
	/** How the values are formatted. */
	readonly format: NumberFormatOptions | undefined = $derived.by(() => this.#props().format);
	/** The platform's locales argument. */
	readonly locale: unknown = $derived.by(() => this.#props().locale);
	/** Whether the value is an array, including a single-thumb array. */
	readonly isArrayValue: boolean = $derived.by(() => Array.isArray(this.#value.current));
	/** The thumbs' values, clamped and in ascending order; an equal list keeps its identity. */
	readonly values: readonly number[] = $derived.by(
		keepShallowEqual(() => toSliderValues(this.#value.current, this.min, this.max)),
	);
	/** The value the field validates and a form submits: the values of a range, else the one. */
	readonly fieldValue: SliderValue = $derived(this.isArrayValue ? this.values : this.values[0]!);
	/** Every thumb's value, formatted with the slider's `locale` and `format`. */
	readonly formattedValues: readonly string[] = $derived.by(() =>
		this.values.map((value) => this.formatValue(value)),
	);
	/** The id Slider.Label renders: the root's id with `-label`. */
	readonly rootLabelId: string = $derived.by(() => `${this.#props().id}-label`);
	/** The root's and the thumbs' `aria-labelledby`: its own, the Field's label, or Slider.Label. */
	readonly ariaLabelledBy: string | undefined = $derived.by(
		() => this.#props().ariaLabelledBy ?? this.labelable.labelId ?? this.#labelId.current,
	);

	/** Slider.Root's state, which every part renders. */
	readonly state: SliderRootState = $derived.by(() => ({
		...this.#field.state,
		activeThumbIndex: this.#active,
		disabled: this.disabled,
		dragging: this.drag.dragging,
		orientation: this.orientation,
		max: this.max,
		min: this.min,
		minStepsBetweenValues: this.minStepsBetweenValues,
		step: this.step,
		values: this.values,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => SliderStoreProps<T>, deps: SliderStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
		this.#fieldset = deps.fieldset;
		this.#formEvent = deps.formEvent;
		this.labelable = deps.labelable;
		this.platform = deps.platform;
		this.#value = new Controllable<SliderValue>({
			source: deps.value,
			default: () => this.#props().defaultValue ?? this.min,
			name: "Slider",
			state: "value",
		});
		this.labelClaim = { claim: (token, id) => this.#claimLabel(token, id) };
		this.thumbs = new OrderedItems<T, SliderThumbFacts>({ order: deps.platform.order });
		this.drag = new SliderDrag<T>({ root: this, focus: deps.platform.focus.record });
		this.#leave = new FocusLeave<T>({
			focus: deps.platform.focus.record,
			scheduler: deps.platform.scheduler,
			// The window's blur leaves the slider too, though the thumb keeps the page's focus.
			inside: (focus) =>
				focus.appFocused && this.thumbs.elements.some((thumb) => focus.within(thumb)),
		});
		this.link = new FieldControlLink(
			() => ({
				value: this.fieldValue,
				name: props().name,
				// A slider always holds a value, so it never marks its field filled.
				filled: false,
				disabled: this.disabled,
				sameValue: (a: unknown, b: unknown) => areValuesEqual(a as SliderValue, b as SliderValue),
			}),
			{ field: deps.field },
		);
	}

	/** The field the slider is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	/** The index of the active (focused or pressed) thumb, or `-1`. */
	get active(): number {
		return this.#active;
	}

	/** The index of the thumb used last, or `-1`; it stays on top of the others. */
	get lastUsedThumbIndex(): number {
		const index = this.#lastUsed;
		return index >= 0 && index < this.values.length ? index : -1;
	}

	/** The reason of the last applied change. */
	get lastChangeReason(): SliderRootChangeEventReason {
		return this.#lastChangeReason;
	}

	/** Slider.Control's element. */
	get controlElement(): T["element"] | null {
		return this.#control;
	}

	/** Where inset thumbs put the indicator's start and end, as percentages of the control. */
	get indicatorPosition(): readonly (number | undefined)[] {
		return this.#indicatorPosition;
	}

	/** `value` formatted with the slider's `locale` and `format`. */
	formatValue(value: number): string {
		return formatNumber(this.platform.locale, value, this.locale, this.format);
	}

	/**
	 * The thumb at `index`'s default `aria-valuetext`: in a two-thumb range, the formatted value
	 * with "start range" or "end range"; with `format`, the formatted value.
	 */
	defaultAriaValueText(index: number): string | undefined {
		if (index < 0) {
			return undefined;
		}
		if (this.values.length === 2) {
			return `${this.formattedValues[index]} ${index === 0 ? "start" : "end"} range`;
		}
		return this.format ? this.formattedValues[index] : undefined;
	}

	/** The value `key` moves the thumb at `index` to, or `null` when it doesn't move it. */
	keyValue(index: number, key: string, shiftKey: boolean): number | null {
		return getKeyboardValue({
			key,
			shiftKey,
			index,
			rtl: this.rtl,
			values: this.values,
			min: this.min,
			max: this.max,
			step: this.step,
			largeStep: this.largeStep,
			minStepsBetweenValues: this.minStepsBetweenValues,
		});
	}

	#claimLabel(token: object, id: string): () => void {
		const releaseLabelable = this.labelable.labelClaim.claim(token, id);
		const releaseSlider = this.#labelId.claim(token, id);
		return () => {
			releaseLabelable();
			releaseSlider();
		};
	}

	// 4. Intents
	/** The thumb at `index` became active (focused or pressed), or none did (`-1`). */
	setActive = (index: number): void => {
		this.#active = this.disabled ? -1 : index;
		if (index !== -1) {
			this.#lastUsed = index;
		}
	};

	/**
	 * Proposes a new value. Calls `onValueChange` first, with an event that carries the value and
	 * name; returns `false` when the value is `NaN` or unchanged, or the change was canceled.
	 */
	setValue = (next: SliderValue, details: SliderRootChangeEventDetails<T>): boolean => {
		if (Number.isNaN(next) || areValuesEqual(next, this.#value.current)) {
			return false;
		}
		const props = this.#props();
		details.event = this.#formEvent(details.event, next, this.name);
		const before = this.values;
		const written = this.#value.set(next, details, props.onValueChange);
		if (!details.isCanceled) {
			this.#lastChangeReason = details.reason as SliderRootChangeEventReason;
		}
		if (written && details.reason !== REASONS.inputChange) {
			const after = this.values;
			this.userChanges.record(
				after.flatMap((value, index) => (value === before[index] ? [] : [index])),
			);
		}
		return written;
	};

	/** Calls `onValueCommitted` with `value`, and counts a commit of the user's changes since the last. */
	commitValue = (
		value: SliderValue,
		reason: SliderRootChangeEventReason,
		event: PlatformEvent<T, SliderRootChangeEventReason>,
	): void => {
		callUser(this.#props().onValueCommitted, value, createGenericEventDetails(reason, event));
		this.userChanges.commit();
	};

	/**
	 * The thumb at `index` was set to `valueInput` by a key or its input. Applies it within the
	 * neighbours and the minimum distance, touches the field and commits an applied change.
	 */
	inputChange = (
		valueInput: number,
		index: number,
		reason: typeof REASONS.keyboard | typeof REASONS.inputChange,
		event: PlatformEvent<T, typeof REASONS.keyboard | typeof REASONS.inputChange>,
	): void => {
		const { values, min, max, isArrayValue } = this;
		const next = getSliderValue(valueInput, index, min, max, isArrayValue, values);
		if (!validateMinimumDistance(next, this.step, this.minStepsBetweenValues)) {
			return;
		}
		const applied = this.setValue(
			next,
			createChangeEventDetails(reason, event, undefined, { activeThumbIndex: index }),
		);
		this.#field.setTouched(true);
		if (applied) {
			this.commitValue(next, reason, event);
		}
	};

	/**
	 * A thumb took focus: it is active, and the field is focused by `holder` (the thumb's own token,
	 * so a thumb disabled while another is focused lets go of nothing) unless it is disabled.
	 */
	thumbFocused = (index: number, holder: FocusHolder): void => {
		this.#leave.entered();
		this.setActive(index);
		this.link.focus(holder);
	};

	/**
	 * A thumb lost focus. Focus moving to another of the slider's thumbs changes nothing more;
	 * once it is known to have left them, the field is touched, no longer focused by `holder` and,
	 * in `onBlur` mode, validates the value with the thumb's own value.
	 */
	thumbBlurred = (index: number, holder: FocusHolder): void => {
		this.setActive(-1);
		this.#leave.blurred(() => this.#left(index, holder));
	};

	#left(index: number, holder: FocusHolder): void {
		this.#field.setTouched(true);
		this.link.releaseFocus(holder);
		if (this.#field.validationMode !== "onBlur") {
			return;
		}
		const { values, min, max, isArrayValue } = this;
		void this.#field.commit(getSliderValue(values[index]!, index, min, max, isArrayValue, values));
	}

	/**
	 * Form reset: back to `defaultValue` without calling `onValueChange`, since a reset is not a
	 * user change, and the field's validity goes back to neutral. Each thumb reports the reset;
	 * repeating it is harmless.
	 */
	reset = (): boolean => {
		const written = this.#value.reset();
		this.link.reset();
		return written;
	};

	/** Slider.Control's element was attached. Returns the release function. */
	setControlElement = (element: T["element"]): (() => void) => {
		this.#control = element;
		return () => {
			if (this.#control === element) {
				this.#control = null;
			}
		};
	};

	/** An inset thumb measured its position; the first and the last place the indicator. */
	setThumbPosition = (index: number, percent: number | undefined): void => {
		const [start, end] = this.#indicatorPosition;
		if (index === 0) {
			this.#indicatorPosition = [percent, end];
		} else if (index === this.values.length - 1) {
			this.#indicatorPosition = [start, percent];
		}
	};

	// 5. Lifetime
	/** Development warnings and the field link. Called once by Slider.Root. */
	connect(): void {
		this.#value.connect();
		this.link.connect();
		// Warns while `max` isn't above `min`.
		watch(
			() => this.min >= this.max,
			(invalid) => {
				if (invalid) {
					warn("Slider `max` must be greater than `min`.");
				}
			},
		);
		// The thumbs keep their order when they move without remounting.
		this.thumbs.connect();
		this.#leave.connect();
	}
}
