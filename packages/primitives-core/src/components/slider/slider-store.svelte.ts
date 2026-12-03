import { untrack } from "svelte";

import { CollectionStore } from "../../foundation/collection/index.js";
import {
	FieldControlLink,
	type FieldRootView,
	type LabelableView,
} from "../../foundation/form/index.js";
import {
	type Bound,
	callUser,
	ClaimedValue,
	type ClaimSlot,
	Controllable,
	createChangeEventDetails,
	createGenericEventDetails,
	type NumberFormatOptions,
	type Orientation,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type TextDirection,
	warn,
	watch,
} from "../../foundation/kernel/index.js";
import { formatNumber } from "../../foundation/number/index.js";
import { SliderDragStore } from "./slider-drag-store.svelte.js";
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
	SliderRootCommitEventDetails,
	SliderRootState,
	SliderThumbAlignment,
	SliderThumbCollisionBehavior,
	SliderThumbMetadata,
	SliderValue,
} from "./slider-types.js";

/** The Slider.Root props the store reads. The `value` binding is one of the deps. */
export interface SliderStoreProps<T extends PlatformTypes> {
	/** The root's id: the `id` prop, else the generated one. */
	readonly id: string;
	/** The initial value, and the value a form reset restores. */
	readonly defaultValue: SliderValue | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: SliderValue, details: SliderRootChangeEventDetails<T>) => void)
		| undefined;
	/** Called when a key, the thumb's input or the end of a press commits a value. */
	readonly onValueCommitted:
		| ((value: SliderValue, details: SliderRootCommitEventDetails<T>) => void)
		| undefined;
	/** Whether the slider ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The lowest value. @default 0 */
	readonly min: number | undefined;
	/** The highest value. @default 100 */
	readonly max: number | undefined;
	/** The amount a key or the pointer steps by. @default 1 */
	readonly step: number | undefined;
	/** The amount Page Up, Page Down and Shift with an arrow step by. @default 10 */
	readonly largeStep: number | undefined;
	/** The steps a range keeps between neighbouring thumbs. @default 0 */
	readonly minStepsBetweenValues: number | undefined;
	/** The slider's axis. @default "horizontal" */
	readonly orientation: Orientation | undefined;
	/** What a dragged thumb does to its neighbours. @default "push" */
	readonly thumbCollisionBehavior: SliderThumbCollisionBehavior | undefined;
	/** How the thumbs sit at the control's ends. @default "center" */
	readonly thumbAlignment: SliderThumbAlignment | undefined;
	/** The slider's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The id of the form the thumbs' inputs belong to, when it isn't their ancestor. */
	readonly form: string | undefined;
	/** How the values are formatted. */
	readonly format: NumberFormatOptions | undefined;
	/** The platform's locales argument, forwarded to its formatter untouched. */
	readonly locale: unknown;
	/** The root's own `aria-labelledby`. */
	readonly ariaLabelledBy: string | undefined;
	/** The text direction the slider is in. */
	readonly direction: TextDirection;
}

/** What a slider is given once, when it is built. */
export interface SliderStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<SliderValue | undefined>;
	/** The field the slider is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The labelable the slider is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The platform: its document order sorts the thumbs, its locale service formats the values. */
	readonly platform: Platform<T>;
	/**
	 * The event `onValueChange` receives for a change: the platform's event carrying the value and
	 * name for form libraries (web: a copy whose `target` is `{ value, name }`).
	 */
	readonly formEvent: <E>(event: E, value: SliderValue, name: string | undefined) => E;
}

/**
 * A slider's values, active thumb and press, its values as text, the layout its parts report, and
 * the slider as its field's control.
 */
export class SliderStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SliderStoreProps<T>;
	readonly #field: FieldRootView<T>;
	readonly #formEvent: SliderStoreDeps<T>["formEvent"];
	/** The labelable the slider is in. */
	readonly labelable: LabelableView;
	/** The platform: its document order sorts the thumbs, its locale service formats the values. */
	readonly platform: Platform<T>;

	// 2. Owned objects
	/** The value as given (unsorted, unclamped): the `value` binding, else the store's own. */
	readonly #value: Controllable<SliderValue>;
	/** The id of the Slider.Label naming the slider: linked once the label mounts, never before. */
	readonly #labelId = new ClaimedValue<string>();
	/** Where Slider.Label claims its id: for the slider and for the labelable it is in. */
	readonly labelClaim: ClaimSlot<string>;
	/** The thumbs, in document order. */
	readonly thumbs: CollectionStore<T, SliderThumbMetadata>;
	/** The pointer press in progress on the control. */
	readonly drag: SliderDragStore<T>;
	/** The slider as its field sees it. */
	readonly link: FieldControlLink<T>;

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor.
	#active = $state(-1);
	#lastUsed = $state(-1);
	#control: T["element"] | null = $state.raw(null);
	#indicatorPosition: readonly (number | undefined)[] = $state.raw([undefined, undefined]);
	// Nothing renders these: the reason of the last applied change (a press's commit reports it), and
	// the last values, kept while a change leaves them equal, so readers re-run only on a real change.
	#lastChangeReason: SliderRootChangeEventReason = REASONS.none;
	#lastValues: number[] | null = null;
	// How many of the user's changes were accepted, and the thumbs the latest one moved.
	#userChanges = $state(0);
	#movedThumbs: readonly number[] = [];
	// How many commits carried accepted user changes, the thumbs those changes moved since the last
	// such commit, and the thumbs the latest one carried.
	#userCommits = $state(0);
	#uncommittedThumbs = new Set<number>();
	#committedThumbs: readonly number[] = [];

	/** Whether the slider ignores user interaction: its Field's or its own prop. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || (this.#props().disabled ?? false),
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
	readonly rtl: boolean = $derived.by(() => this.#props().direction === "rtl");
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
	/** The thumbs' values, clamped to the range and in ascending order. */
	readonly values: readonly number[] = $derived.by(() => {
		const next = toSliderValues(this.#value.current, this.min, this.max);
		const last = this.#lastValues;
		if (last && areValuesEqual(last, next)) {
			return last;
		}
		this.#lastValues = next;
		return next;
	});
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
		this.thumbs = new CollectionStore<T, SliderThumbMetadata>({ order: deps.platform.order });
		this.drag = new SliderDragStore<T>({ root: this });
		this.link = new FieldControlLink(
			() => ({
				value: this.fieldValue,
				name: props().name,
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

	/**
	 * How many of the user's changes (a key, a press, a drag) were accepted: the input of each thumb
	 * one moved announces it. A change made on the input itself is announced by the input.
	 */
	get userChanges(): number {
		return this.#userChanges;
	}

	/** Whether the user's latest accepted change moved the thumb at `index`. */
	isMovedByUserChange(index: number): boolean {
		return this.#movedThumbs.includes(index);
	}

	/**
	 * How many commits (a key, the end of a press or drag) carried accepted user changes: the input
	 * of each thumb they moved announces the commit, as a native range input's `change` on release.
	 */
	get userCommits(): number {
		return this.#userCommits;
	}

	/** Whether the latest commit of user changes moved the thumb at `index`. */
	isCommittedByUserChange(index: number): boolean {
		return this.#committedThumbs.includes(index);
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
		const releaseLabelable = this.labelable.registerLabelId(token, id);
		const releaseSlider = this.#labelId.claim(token, id);
		return () => {
			releaseLabelable();
			releaseSlider();
		};
	}

	// 4. Intents
	/** The thumb at `index` became active (focused or pressed), or none did (`-1`). */
	setActive = (index: number): void => {
		this.#active = index;
		if (index !== -1) {
			this.#lastUsed = index;
		}
	};

	/**
	 * Proposes a new value. Calls `onValueChange` first, with an event that carries the value and
	 * name; returns `false` when the value is `NaN` or unchanged, or the change was canceled.
	 */
	setValue = (next: SliderValue, details: SliderRootChangeEventDetails<T>): boolean => {
		if (
			Number.isNaN(next) ||
			areValuesEqual(
				next,
				untrack(() => this.#value.current),
			)
		) {
			return false;
		}
		const props = this.#props();
		details.event = this.#formEvent(
			details.event,
			next,
			untrack(() => this.name),
		);
		const before = untrack(() => this.values);
		const written = this.#value.set(next, details, props.onValueChange);
		if (!details.isCanceled) {
			this.#lastChangeReason = details.reason as SliderRootChangeEventReason;
		}
		if (written && details.reason !== REASONS.inputChange) {
			const after = untrack(() => this.values);
			this.#movedThumbs = after.flatMap((value, index) => (value === before[index] ? [] : [index]));
			for (const index of this.#movedThumbs) {
				this.#uncommittedThumbs.add(index);
			}
			this.#userChanges += 1;
		}
		return written;
	};

	/** Calls `onValueCommitted` with `value`, and counts a commit of the user's changes since the last. */
	commit = (
		value: SliderValue,
		reason: SliderRootChangeEventReason,
		event: PlatformEvent<T, SliderRootChangeEventReason>,
	): void => {
		callUser(this.#props().onValueCommitted, value, createGenericEventDetails(reason, event));
		if (this.#uncommittedThumbs.size > 0) {
			this.#committedThumbs = [...this.#uncommittedThumbs];
			this.#uncommittedThumbs.clear();
			this.#userCommits += 1;
		}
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
			this.commit(next, reason, event);
		}
	};

	/**
	 * A thumb took focus: it is active, and the field is focused by `owner` (the thumb's own token,
	 * so a thumb disabled while another is focused lets go of nothing) unless it is disabled.
	 */
	thumbFocused = (index: number, owner: object, disabled: boolean): void => {
		this.setActive(index);
		this.holdFocus(owner, disabled);
	};

	/** The focused thumb (`owner`) holds the field's focused state while it is enabled. */
	holdFocus = (owner: object, disabled: boolean): void => {
		if (!disabled) {
			this.#field.focus(owner);
		}
	};

	/** The thumb (`owner`) lets go of the field's focused state without a blur: disabled or gone. */
	releaseFocus = (owner: object): void => {
		this.#field.blur(owner);
	};

	/**
	 * A thumb lost focus. Focus moving to another of the slider's thumbs changes nothing more;
	 * otherwise the field is touched, no longer focused by `owner` and, in `onBlur` mode, validates
	 * the value with the thumb's own value.
	 */
	thumbBlurred = (index: number, owner: object, toAnotherThumb: boolean): void => {
		this.setActive(-1);
		if (toAnotherThumb) {
			return;
		}
		this.#field.setTouched(true);
		this.#field.blur(owner);
		if (this.#field.validationMode !== "onBlur") {
			return;
		}
		const { values, min, max, isArrayValue } = this;
		void this.#field.commit(getSliderValue(values[index]!, index, min, max, isArrayValue, values));
	};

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
			if (untrack(() => this.#control) === element) {
				this.#control = null;
			}
		};
	};

	/** An inset thumb measured its position; the first and the last place the indicator. */
	setThumbPosition = (index: number, percent: number | undefined): void => {
		const [start, end] = untrack(() => this.#indicatorPosition);
		if (index === 0) {
			this.#indicatorPosition = [percent, end];
		} else if (index === untrack(() => this.values.length) - 1) {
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
		// A disabled slider has no active thumb.
		watch(
			() => this.disabled && this.#active !== -1,
			(deactivate) => {
				if (deactivate) {
					this.setActive(-1);
				}
			},
		);
	}
}
