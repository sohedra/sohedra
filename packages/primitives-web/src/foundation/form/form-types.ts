import type {
	FieldRootView,
	FieldControlLink,
	LabelableView,
	LabelableControlId,
	ControlLabels,
	InputRegistration,
	FieldRootState,
	TextInputFacts,
} from "@sohedra/primitives-core/foundation/form";
import type { REASONS, Bound, UserChanges } from "@sohedra/primitives-core/foundation/kernel";
import type { Attachment } from "svelte/attachments";
import type { HTMLInputAttributes, FormEventHandler } from "svelte/elements";

import type { WebTypes, SohedraChangeEventDetails, Props } from "../kernel/index.js";

export type LabelableElement = HTMLElement & {
	labels?: NodeListOf<HTMLLabelElement> | null | undefined;
};

export interface LabelWatcher {
	observer: MutationObserver;
	callbacks: Set<() => void>;
}

/** What the wiring reads of a checked control's store (Switch, Checkbox, Radio). */
export interface CheckedControlView {
	readonly field: FieldRootView<WebTypes>;
	readonly link: FieldControlLink<WebTypes>;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	/** The labelable control's id in its labelable. */
	readonly controlId: LabelableControlId;
	/** The control's `aria-labelledby`. */
	readonly labels: ControlLabels;
	readonly checked: boolean;
	readonly defaultChecked: boolean;
	readonly disabled: boolean;
	readonly required: boolean;
	/** Whether the user may change the control. */
	readonly interactive: boolean;
	/**
	 * The field link the hidden input registers under, when it isn't the control's own: a group's,
	 * or `null` for none (a parent checkbox isn't submitted).
	 */
	readonly inputOwner?: FieldControlLink<WebTypes> | null | undefined;
	/** What the hidden input stands for in a group: its value and the element focused for it. */
	readonly inputRegistration?: InputRegistration<WebTypes> | undefined;
	/**
	 * Whether the visible element's `aria-invalid` shows its field's validity (a radio outside a
	 * group doesn't).
	 * @default true
	 */
	readonly reportsInvalid?: boolean | undefined;
	/** Proposes a checked state; `false` when it was refused, canceled or declined. */
	setChecked(next: boolean, details: SohedraChangeEventDetails<typeof REASONS.none>): boolean;
	/**
	 * The hidden input shows `next`, set from outside or reporting the control's own state back;
	 * `false` when the input must show `checked` again.
	 */
	inputChecked(next: boolean, details: SohedraChangeEventDetails<typeof REASONS.none>): boolean;
	/** A form reset: back to the default without the change callback. */
	reset(): boolean;
	/** The control lost focus. */
	focusOut(): void;
}

/** What the part tells `useCheckedControl`, from its props function. */
export interface CheckedControlOptions {
	/** The hidden input's type. */
	readonly type: "checkbox" | "radio";
	/** The visible element's id when it is not the labelable control. */
	readonly rootId: string;
	/** Whether the visible element is a native button, and so the labelable control itself. */
	readonly native: boolean;
	/** The `form` prop: the form that owns the hidden input. */
	readonly form: string | undefined;
	/** The name the hidden input submits under. */
	readonly name: string | undefined;
	/** What the hidden input submits while checked: the `value` prop. */
	readonly value: string | undefined;
	/** The value a form gets while the control is off: the `uncheckedValue` prop. */
	readonly uncheckedValue?: string | undefined;
	/** Whether the hidden input renders `readonly` (a radio's does). */
	readonly readOnly?: boolean | undefined;
	/**
	 * Whether the hidden input carries the field's descriptions and `aria-invalid`.
	 * @default true
	 */
	readonly inputValidation?: boolean | undefined;
	/** Whether a click whose default a handler before ours prevented does nothing (a radio's). */
	readonly skipsPrevented?: boolean | undefined;
	/** The `inputRef` binding. */
	readonly inputRef: Bound<HTMLInputElement | null | undefined>;
}

/** What `useCheckedControl` returns. */
export interface CheckedControl {
	/**
	 * The visible element's id: the labelable control's when it is a native button, else
	 * `rootId`. A value, not a prop inside `props`, so the part writes it where the server HTML
	 * has it: before the part's own attributes.
	 */
	readonly id: string;
	/**
	 * For the visible element: its `aria-labelledby`, the press, focus and blur handlers, and, as
	 * attachments inside, its place in its field (the element a form focuses).
	 */
	readonly props: Props;
	/** For `Part`'s `after`: button semantics, then the field's descriptions and `aria-invalid`. */
	readonly after: (merged: Props) => Props;
	/** The hidden input that holds the value for forms and native labels. */
	readonly hidden: HTMLInputAttributes;
	/** The input that submits `uncheckedValue` while the control is off. */
	readonly unchecked: HTMLInputAttributes;
	/** The hidden input, while mounted. */
	readonly input: HTMLInputElement | null;
}

/** What a control rendered as another text control's element reads of that owner. */
export interface FieldControlOwnerView {
	/** The owner's state, which the rendered control's `class` and `style` functions receive. */
	readonly state: FieldRootState;
}

/** What a control's native input reads of the control. */
export interface FieldNativeInputView {
	readonly field: FieldRootView<WebTypes>;
	readonly labelable: LabelableView;
	/** The control's link, which the input is registered under. */
	readonly link: FieldControlLink<WebTypes>;
	readonly disabled: boolean;
	/** `false` when the input doesn't report the field's `aria-invalid`. */
	readonly reportsInvalid?: boolean | undefined;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** A native input that mirrors the store's value: a hidden input, or a slider thumb's range. */
export interface FieldNativeInputMirror {
	/** The text the input shows: the store's value. */
	readonly value: () => string;
	/** The default the browser's own reset restores; without it, the default follows the value. */
	readonly defaultValue?: (() => string) | undefined;
	/** The user's accepted changes, which the input announces. */
	readonly changes: UserChanges;
	/** Which of the control's inputs this is, for a control with several (see `attachUserChanges`). */
	readonly index?: (() => number) | undefined;
	/** A value set on the input from outside (autofill, a script); the input shows `value` after. */
	readonly set: (input: HTMLInputElement, event: Event) => void;
}

/** What `useFieldNativeInput` returns. */
export interface FieldNativeInput {
	/**
	 * For the input: a mirror's value and default, the native form reset, the mirror's
	 * announcements, and its registration with the field for its native validity.
	 */
	readonly attachments: { readonly [key: symbol]: Attachment<HTMLInputElement> };
	/** A mirror's `input` or `change` handler: a value set from outside. Its own announcements are none. */
	readonly onValueSet: FormEventHandler<HTMLInputElement>;
	/** For the end of the input's merge chain: the field's descriptions and `aria-invalid`. */
	readonly after: (props: Props) => Props;
}

/** What the wiring reads of a text control in a Field (Field.Control, PasswordField.Input). */
export interface FieldValueControlView {
	readonly field: FieldRootView<WebTypes>;
	readonly link: FieldControlLink<WebTypes>;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	/** The control's id in its labelable. */
	readonly controlId: LabelableControlId;
	readonly disabled: boolean;
	/** The submitted name. */
	readonly name: string | undefined;
	/** The value as the element shows it. */
	readonly serialized: string;
	/** The default value as the element's default. */
	readonly defaultSerialized: string;
	/**
	 * The element shows `text`, typed or set from outside (autofill, a script); `false` when it
	 * must show `serialized` again. The element's own text reported back is no change.
	 */
	input(text: string, event: Event, source: TextInputFacts): boolean;
	/** The element took focus. */
	focusIn(): void;
	/** The element lost focus showing `text`. */
	focusOut(text: string): void;
	/** Enter in the element: `readText` gives the text to validate when it validates. */
	enter(readText: () => string, source: TextInputFacts & { form: Element | null }): void;
	/** Takes text the element already shows (typed before hydration) as the value. */
	adopt(text: string): void;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** What `useFieldValueControl` returns. */
export interface FieldValueControl {
	/**
	 * The control's id: its labelable's, the `id` prop or the default. A value, so the part writes
	 * it where the server HTML has it: before the part's own attributes.
	 */
	readonly id: string;
	/**
	 * For the control's element: `disabled`, `name`, its `aria-labelledby`, the server's value, the
	 * text, focus and Enter handlers, and, as attachments inside, the value it shows, its native
	 * input for the field's validity, the element a form focuses, and the native form reset.
	 */
	readonly props: Props;
	/** For `Part`'s `after`: the field's descriptions and `aria-invalid`, after the user's own. */
	readonly after: (merged: Props) => Props;
}
