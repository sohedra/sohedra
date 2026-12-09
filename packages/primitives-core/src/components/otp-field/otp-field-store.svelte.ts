import { DEV } from "esm-env";

import { CollectionStore } from "../../foundation/collection/index.js";
import {
	ControlLabels,
	FieldControlLink,
	type FieldRootView,
	type FieldsetView,
	type FocusHolder,
	LabelableControlId,
	type LabelableView,
	type TextInputSource,
} from "../../foundation/form/index.js";
import {
	type Bound,
	callUser,
	Controllable,
	createGenericEventDetails,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type TextDirection,
	Timeout,
	UserChanges,
	warn,
	watch,
} from "../../foundation/kernel/index.js";
import { getOTPValidation, normalizeOTPValue, type OTPValidationType } from "./otp-field-rules.js";
import { OTPFieldTextEntry } from "./otp-field-text-entry.js";
import type {
	OTPFieldEntryReason,
	OTPFieldInputState,
	OTPFieldRootChangeEventDetails,
	OTPFieldRootCompleteEventDetails,
	OTPFieldRootInvalidEventDetails,
	OTPFieldRootState,
} from "./otp-field-types.js";

/** The OTPField.Root props the store reads. The `value` binding is one of the deps. */
export interface OTPFieldStoreProps<T extends PlatformTypes> {
	/** The first slot's id; the others derive theirs from it. */
	readonly id: string | undefined;
	/** The initial value, and the value a form reset restores. */
	readonly defaultValue: string | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: string, details: OTPFieldRootChangeEventDetails<T>) => void)
		| undefined;
	/** Called with entered text some of whose characters were rejected. */
	readonly onValueInvalid:
		| ((value: string, details: OTPFieldRootInvalidEventDetails<T>) => void)
		| undefined;
	/** Called once typing or pasting completes the value. */
	readonly onValueComplete:
		| ((value: string, details: OTPFieldRootCompleteEventDetails<T>) => void)
		| undefined;
	/** The number of slots. */
	readonly length: number;
	/** Whether a completed value submits the form. */
	readonly autoSubmit: boolean | undefined;
	/** Whether the slots hide their characters. */
	readonly mask: boolean | undefined;
	/** The autocomplete hint of the first slot and the hidden input. */
	readonly autoComplete: string | undefined;
	/** The software keyboard hint as given; the validation type gives the default. */
	readonly inputMode: string | undefined;
	/** The characters the value accepts. */
	readonly validationType: OTPValidationType | undefined;
	/** The user's normalization, after the validation type's filtering. */
	readonly normalizeValue: ((value: string) => string) | undefined;
	/** Whether the field ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user can't change the value. */
	readonly readOnly: boolean | undefined;
	/** Whether a form needs a value. */
	readonly required: boolean | undefined;
	/** The field's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The id of the form the hidden input and the slots belong to. */
	readonly form: string | undefined;
	/** The root's own `aria-labelledby`. */
	readonly ariaLabelledBy: string | undefined;
	/** The text direction the field is in. */
	readonly direction: TextDirection;
}

/** What an OTP field is given once, when it is built. */
export interface OTPFieldStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<string | undefined>;
	/** The field the OTP field is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the OTP field: disabling it disables the OTP field. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the OTP field is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The first slot's id when neither the `id` prop nor the labelable gives one. */
	readonly defaultId: string;
	/** The platform: the slots' order, focus, the leave wait and form submission. */
	readonly platform: Platform<T>;
}

/** The facts a platform passes when a slot loses focus. */
export interface OTPFieldSlotBlurSource extends TextInputSource {
	/**
	 * Whether focus moved to an element inside the root (another slot). A platform that cannot tell
	 * leaves it out: the field then waits for a slot to take focus before it counts as left.
	 */
	readonly insideRoot?: boolean | undefined;
}

/**
 * An OTP field's value, its slots, the active slot and focus in it. A change moves focus and
 * reports completion once the value it made is the value, so a controlled value accepted later
 * still does, and a stale one doesn't. Every focus move goes through the platform and selects the
 * slot's character, so typing replaces it.
 */
export class OTPFieldStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => OTPFieldStoreProps<T>;
	readonly #field: FieldRootView<T>;
	readonly #fieldset: FieldsetView;
	/** The platform: the slots' order, focus, the leave wait and form submission. */
	readonly platform: Platform<T>;

	// 2. Owned objects
	/** The user's accepted entries: the platform's hidden input announces each. */
	readonly userChanges = new UserChanges();
	/** The value: the `value` binding when controlled, else the store's own. */
	readonly #value: Controllable<string>;
	/** The slots, in document order. */
	readonly slots: CollectionStore<T>;
	/** The OTP field as its Field sees it: the value, focused through the first slot. */
	readonly link: FieldControlLink<T>;
	/** The labelable the OTP field is in. */
	readonly labelable: LabelableView;
	/** The first slot's id in its labelable (a Field's label points at it). */
	readonly controlId: LabelableControlId;
	/** The root's `aria-labelledby`: its own, the Field's label, or the first slot's native label. */
	readonly labels: ControlLabels;
	/** Typing, pasting, autofill and keys in the slots. */
	readonly textEntry: OTPFieldTextEntry<T>;
	/** The wait after a slot lost focus without saying where focus went (see `slotFocusOut`). */
	readonly #leaveTimeout: Timeout;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor.
	#focused = $state(false);
	#focusedIndex = $state(0);
	// Nothing renders these: the completion to report once a change's value is applied, the hidden
	// input a completion submits the form through, the slot that holds the focused state, the slot
	// to focus once the value is the one a change made, and the root element.
	#pendingComplete: {
		readonly value: string;
		readonly details: OTPFieldRootCompleteEventDetails<T>;
	} | null = null;
	#hiddenInput: T["element"] | null = null;
	#owner: FocusHolder | null = null;
	#pendingFocus: { readonly index: number; readonly value: string } | null = null;
	#root: T["element"] | null = null;

	/** Whether the field ignores user interaction: its own prop, its field's or its fieldset's. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || this.#fieldset.disabled || (this.#props().disabled ?? false),
	);
	/** Whether the user can't change the value. */
	readonly readOnly: boolean = $derived.by(() => this.#props().readOnly ?? false);
	/** Whether the user may change the value: it is neither disabled nor read-only. */
	readonly interactive: boolean = $derived(!this.disabled && !this.readOnly);
	/** Whether a form needs a value. */
	readonly required: boolean = $derived.by(() => this.#props().required ?? false);
	/** The submitted name: the Field's, else the OTP field's own. */
	readonly name: string | undefined = $derived.by(() => this.#field.name ?? this.#props().name);
	/** The id of the form the hidden input and the slots belong to, if not the one they sit in. */
	readonly form: string | undefined = $derived.by(() => this.#props().form);
	/** The number of slots. */
	readonly length: number = $derived.by(() => this.#props().length);
	/** Whether `length` is a positive integer: the hidden input renders only then. */
	readonly hasValidLength: boolean = $derived(Number.isInteger(this.length) && this.length > 0);
	/** The characters the value accepts. @default "numeric" */
	readonly validationType: OTPValidationType = $derived.by(
		() => this.#props().validationType ?? "numeric",
	);
	readonly #validation = $derived(getOTPValidation(this.validationType));
	/** Each slot's `pattern`. */
	readonly slotPattern: string | undefined = $derived(this.#validation?.slotPattern);
	/** The hidden input's `pattern`, for the whole value. */
	readonly pattern: string | undefined = $derived(this.#validation?.getRootPattern(this.length));
	/** The software keyboard hint: the prop, else the validation type's. */
	readonly inputMode: string | undefined = $derived.by(
		() => this.#props().inputMode ?? this.#validation?.inputMode,
	);
	/** The autocomplete hint of the first slot and the hidden input. */
	readonly autoComplete: string = $derived.by(() => this.#props().autoComplete ?? "one-time-code");
	/** Whether the slots hide their characters. */
	readonly mask: boolean = $derived.by(() => this.#props().mask ?? false);
	/** Whether the field reads right to left (the arrow keys swap). */
	readonly rtl: boolean = $derived.by(() => this.#props().direction === "rtl");
	/** The value, normalized: filtered by the validation type and `normalizeValue`, clamped. */
	readonly value: string = $derived.by(() => this.normalize(this.#value.current));
	/** Whether a slot holds a character. */
	readonly filled: boolean = $derived(this.value !== "");
	/** The slot that takes Tab focus: the focused one, else the end of the value. */
	readonly activeIndex: number = $derived.by(() => {
		const { length, value } = this;
		return this.#focused
			? Math.min(this.#focusedIndex, Math.max(length - 1, 0))
			: Math.min(value.length, length - 1);
	});
	/** OTPField.Root's state; each slot adds its own character (`slotState`). */
	readonly state: OTPFieldRootState = $derived.by(() => ({
		...this.#field.state,
		complete: this.value.length === this.length,
		disabled: this.disabled,
		filled: this.filled,
		focused: this.#focused,
		length: this.length,
		readOnly: this.readOnly,
		required: this.required,
		value: this.value,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => OTPFieldStoreProps<T>, deps: OTPFieldStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
		this.#fieldset = deps.fieldset;
		this.platform = deps.platform;
		this.#value = new Controllable<string>({
			source: deps.value,
			default: () => this.#props().defaultValue ?? "",
			name: "OTPField",
			state: "value",
		});
		this.slots = new CollectionStore<T>({ order: deps.platform.order });
		this.link = new FieldControlLink(
			() => ({
				value: this.value,
				name: props().name,
				filled: this.filled,
				disabled: this.disabled,
				getElement: () => this.slots.elementAt(0),
			}),
			{ field: deps.field },
		);
		this.labelable = deps.labelable;
		this.controlId = new LabelableControlId(() => ({ id: props().id }), {
			labelable: deps.labelable,
			defaultId: deps.defaultId,
		});
		this.labels = new ControlLabels(() => ({
			explicit: props().ariaLabelledBy,
			labelId: deps.labelable.labelId,
			label: undefined,
			enableFallback: true,
			sourceId: this.controlId.value,
		}));
		this.textEntry = new OTPFieldTextEntry<T>({ root: this });
		this.#leaveTimeout = new Timeout(deps.platform.scheduler);
		this.#focusedIndex = Math.min(this.value.length, this.length - 1);
	}

	/** The field the OTP field is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	/** Whether one of the slots is focused. */
	get focused(): boolean {
		return this.#focused;
	}

	/** The root element, attached by the platform. */
	get root(): T["element"] | null {
		return this.#root;
	}

	/** The slots' `aria-labelledby`: the root's label, unless the root has its own. */
	get inputAriaLabelledBy(): string | undefined {
		return this.#props().ariaLabelledBy == null ? this.labels.value : undefined;
	}

	/** The `normalizeValue` prop, for text entry's own normalization. */
	get normalizeValue(): ((value: string) => string) | undefined {
		return this.#props().normalizeValue;
	}

	/** `value` normalized as the field stores it. */
	normalize(value: string | null | undefined): string {
		return normalizeOTPValue(value, this.length, this.validationType, this.#props().normalizeValue);
	}

	/** The id of the slot at `index`: the first takes the field's id, the others `{id}-{n}`. */
	slotId(index: number): string | undefined {
		const id = this.controlId.value;
		if (!id) {
			return undefined;
		}
		return index === 0 ? id : `${id}-${index + 1}`;
	}

	/** The state of the slot at `index`. */
	slotState(index: number): OTPFieldInputState {
		const value = this.value[index] ?? "";
		return { ...this.state, value, index, filled: value !== "" };
	}

	// 4. Intents
	/**
	 * Proposes `next`, normalized. `onValueChange` runs first and may cancel. A change that
	 * completes the value by typing or pasting reports `onValueComplete` once the value is applied;
	 * a complete paste that leaves the value as it was reports it at once. Returns the value the
	 * change proposed, or `null` when nothing changed. An accepted change counts as a user change.
	 */
	setValue = (next: string, details: OTPFieldRootChangeEventDetails<T>): string | null =>
		this.#propose(next, details, true);

	/**
	 * The platform's hidden input was set to `next` from outside (autofill, a script): proposed as
	 * {@link setValue} does, but the input already announced it, so it counts as no user change.
	 */
	inputValue = (next: string, details: OTPFieldRootChangeEventDetails<T>): string | null =>
		this.#propose(next, details, false);

	#propose(
		next: string,
		details: OTPFieldRootChangeEventDetails<T>,
		byUser: boolean,
	): string | null {
		const normalized = this.normalize(next);
		const reason = details.reason;
		const length = this.length;
		const current = this.value;
		const completes =
			(reason === REASONS.inputChange || reason === REASONS.inputPaste) &&
			normalized.length === length &&
			(current.length !== length || reason === REASONS.inputPaste);
		const completeDetails: OTPFieldRootCompleteEventDetails<T> | null = completes
			? createGenericEventDetails(reason, details.event as PlatformEvent<T, OTPFieldEntryReason>)
			: null;

		if (normalized === current) {
			if (completeDetails) {
				this.#complete(normalized, completeDetails);
			}
			return null;
		}

		const written = this.#value.set(normalized, details, this.#props().onValueChange);
		if (details.isCanceled) {
			return null;
		}
		if (written && byUser) {
			this.userChanges.record();
		}
		if (completeDetails) {
			this.#pendingComplete = { value: normalized, details: completeDetails };
		} else if (normalized.length !== length) {
			this.#pendingComplete = null;
		}
		return normalized;
	}

	/** Reports text whose characters were rejected to `onValueInvalid`. */
	reportInvalid = (
		raw: string,
		reason: OTPFieldEntryReason,
		event: PlatformEvent<T, OTPFieldEntryReason>,
	): void => {
		callUser(this.#props().onValueInvalid, raw, createGenericEventDetails(reason, event));
	};

	/** Focuses and selects the slot at `index`, clamped to the slots there are. */
	focusSlot = (index: number): void => {
		const elements = this.slots.elements;
		const target = elements[Math.min(Math.max(index, 0), Math.max(elements.length - 1, 0))];
		if (target) {
			this.platform.focus.focus(target, { select: true });
		}
	};

	/** Focuses the slot at `index` once the value is `value` (now, or when a controlled value is). */
	queueFocus = (index: number, value: string): void => {
		this.#pendingFocus = { index, value };
	};

	/**
	 * The slot at `index` received focus. A slot past the end of the value hands focus to the end
	 * and returns `false`; otherwise it becomes the active slot.
	 */
	slotFocused = (index: number): boolean => {
		const end = this.value.length;
		if (index > end) {
			this.focusSlot(Math.min(end, this.length - 1));
			return false;
		}
		this.#focusedIndex = index;
		return true;
	};

	/**
	 * Marks the field focused by the slot `owner`, or releases it while `owner` holds it. A
	 * disabled field doesn't take the focused state.
	 */
	setSlotFocused = (owner: FocusHolder, focused: boolean): void => {
		if (focused ? this.disabled : this.#owner !== owner) {
			return;
		}
		this.#owner = focused ? owner : null;
		this.#focused = focused;
		if (focused) {
			this.link.focus(owner);
		} else {
			this.link.releaseFocus(owner);
		}
	};

	/**
	 * A press on the slot at `index` (a mouse button going down). Unless prevented or disabled, the
	 * slot is focused and selected here, and the platform prevents its own handling (returns
	 * `true`), so a press never leaves the caret inside the slot.
	 */
	slotPress = (index: number, source: TextInputSource): boolean => {
		if (source.prevented || this.disabled) {
			return false;
		}
		this.focusSlot(index);
		return true;
	};

	/**
	 * The slot at `index`, whose share of the focused state `owner` holds, took focus. Unless
	 * prevented or disabled, the field is focused and the slot becomes the active one. Returns
	 * whether the platform selects the slot's character (`false` when the slot handed focus on).
	 */
	slotFocusIn = (owner: FocusHolder, index: number, source: TextInputSource): boolean => {
		// Focus is still inside the field: a slot that lost it without saying where has not left.
		this.#leaveTimeout.clear();
		if (source.prevented || this.disabled) {
			return false;
		}
		this.setSlotFocused(owner, true);
		return this.slotFocused(index);
	};

	/**
	 * A slot lost focus. A prevented blur, or a move to another slot (`insideRoot`), keeps the
	 * focused state; otherwise focus left the field. When the platform cannot say where focus went,
	 * the field counts as left only if no slot takes focus within a 0 ms timeout.
	 */
	slotFocusOut = (source: OTPFieldSlotBlurSource): void => {
		if (source.prevented || source.insideRoot) {
			return;
		}
		if (source.insideRoot === undefined) {
			this.#leaveTimeout.start(0, () => this.focusLeft());
			return;
		}
		this.focusLeft();
	};

	/** Focus left the field: touches it and, in `onBlur` mode, validates the value. */
	focusLeft = (): void => {
		const field = this.#field;
		field.setTouched(true);
		this.#focused = false;
		if (this.#owner) {
			this.link.releaseFocus(this.#owner);
		}
		if (field.validationMode === "onBlur") {
			void field.commit(this.value);
		}
	};

	/** The platform attached the root element. Returns the release. */
	attachRoot = (element: T["element"]): (() => void) => {
		this.#root = element;
		return () => {
			if (this.#root === element) {
				this.#root = null;
			}
		};
	};

	/** The platform attached the hidden input. Returns the release. */
	attachHiddenInput = (element: T["element"]): (() => void) => {
		this.#hiddenInput = element;
		return () => {
			if (this.#hiddenInput === element) {
				this.#hiddenInput = null;
			}
		};
	};

	/**
	 * Form reset: back to `defaultValue` without `onValueChange`, since a reset is not a user
	 * change, and the field's validity goes back to neutral.
	 */
	reset = (): void => {
		this.#pendingFocus = null;
		this.#pendingComplete = null;
		this.#value.reset();
		this.link.reset();
	};

	#complete(value: string, details: OTPFieldRootCompleteEventDetails<T>): void {
		callUser(this.#props().onValueComplete, value, details);
		if (!this.#props().autoSubmit) {
			return;
		}
		// The hidden input renders only for a valid `length`; the slots always do.
		const control = this.#hiddenInput ?? this.slots.elementAt(0);
		if (control) {
			this.platform.form.requestSubmit(control);
		}
	}

	/**
	 * The value changed to `value`: applies the focus queued for it, and drops a stale one. With
	 * none queued, a value that shrank past the focused slot moves focus and the tab stop to its end.
	 */
	#settleFocus(value: string): void {
		const pending = this.#pendingFocus;
		this.#pendingFocus = null;
		if (pending && pending.value === value) {
			this.focusSlot(pending.index);
		} else if (this.#focused && this.#focusedIndex > value.length) {
			// Set directly: slots that unmount with the change may not have their new indexes yet.
			this.#focusedIndex = value.length;
			this.focusSlot(value.length);
		}
	}

	// 5. Lifetime
	/**
	 * The field link, the first slot's id, the wait for focus, the queued focus and completion, and
	 * development warnings. Called once by OTPField.Root.
	 */
	connect(): void {
		this.#value.connect();
		this.link.connect();
		this.controlId.connect();
		// The wait for focus to come back to a slot never outlives the field.
		$effect(() => this.#leaveTimeout.clear);
		// A change's queued focus and completion apply once its value is the value.
		watch(
			() => this.value,
			(value) => {
				this.#settleFocus(value);
				const complete = this.#pendingComplete;
				this.#pendingComplete = null;
				if (complete && complete.value === value) {
					this.#complete(value, complete.details);
				}
			},
			{ lazy: true },
		);
		if (DEV) {
			this.#warnAboutLength();
		}
		// The slots keep their order when they move without remounting.
		this.slots.connect();
	}

	/** `length` must be a positive integer, and match the number of slots once they mount. */
	#warnAboutLength(): void {
		// Warns while the rendered slots don't match a valid `length`.
		watch([() => this.length, () => this.slots.size], ([length, count]) => {
			if (!Number.isInteger(length) || length <= 0 || count === 0 || count === length) {
				return;
			}
			warn(
				"<OTPField.Root> `length` must match the number of rendered <OTPField.Input /> parts.",
				`Received \`length={${length}}\` but rendered ${count} input${count === 1 ? "" : "s"}.`,
			);
		});
		// Warns while `length` isn't a positive integer.
		watch(
			() => this.length,
			(length) => {
				if (!Number.isInteger(length) || length <= 0) {
					warn(
						`<OTPField.Root> \`length\` must be a positive integer. Received \`length={${String(length)}}\`.`,
					);
				}
			},
		);
	}
}
