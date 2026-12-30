import type {
	FieldControlLink,
	FieldRootView,
	InputRegistration,
	LabelableView,
	TextInputFacts,
	ValidityFlag,
} from "@sohedra/primitives-core/foundation/form";
import type { ChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

import type { LynxTypes, Props } from "../kernel/index.js";

/** What the wiring reads of a checked control's store (Switch, Checkbox, Radio). */
export interface CheckedControlView {
	readonly field: FieldRootView<LynxTypes>;
	readonly link: FieldControlLink<LynxTypes>;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	readonly checked: boolean;
	readonly disabled: boolean;
	readonly required: boolean;
	/**
	 * The field link the control registers under, when it isn't its own: a group's, or `null` for
	 * none (a parent checkbox isn't submitted).
	 */
	readonly inputOwner?: FieldControlLink<LynxTypes> | null | undefined;
	/** What the control stands for in a group: its value and the element focused for it. */
	readonly inputRegistration?: InputRegistration<LynxTypes> | undefined;
	/** Proposes a checked state; `false` when it was refused, canceled or declined. */
	setChecked(
		next: boolean,
		details: ChangeEventDetails<typeof REASONS.none, {}, LynxTypes>,
	): boolean;
	/** A form reset: back to the default without the change callback. */
	reset(): boolean;
	/** The control lost focus. */
	focusOut(): void;
}

/** What the part tells `useCheckedControl`, from its props function. */
export interface CheckedControlOptions {
	/** Whether a press only ever turns it on, as a radio's does. */
	readonly isRadio?: boolean | undefined;
	/** Whether it shows the mixed state, which is neither on nor off. */
	readonly isMixed?: boolean | undefined;
	/**
	 * Whether a value that is required is missing.
	 * @default whether it is required and off
	 */
	readonly missing?: boolean | undefined;
	/**
	 * Whether a press on its labelable's label presses it. One in a group shares the group's label.
	 * @default true
	 */
	readonly ownsLabel?: boolean | undefined;
}

/** What `useCheckedControl` returns. */
export interface CheckedControl {
	/** For the element: the press, focus and blur, and its place in its field, form and label. */
	readonly props: Props;
	/** For `Part`'s `after`: the button semantics. */
	readonly after: (merged: Props) => Props;
}

/** What `useFieldInput` reads of a control that holds a text. */
export interface FieldInputView {
	readonly field: FieldRootView<LynxTypes>;
	readonly link: FieldControlLink<LynxTypes>;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	readonly disabled: boolean;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** What `useFieldInput` is told of the text, live. */
export interface FieldInputFacts {
	/** Whether a form needs a value and there is none. */
	readonly missing: () => boolean;
	/** The rule the value breaks, if any. */
	readonly mismatch?: (() => ValidityFlag | undefined) | undefined;
	/** Its label was pressed by the tap `event`: puts focus in it. */
	readonly focus: (element: LynxTypes["element"], event: LynxTouchEvent) => void;
}

/** What the wiring reads of a text control in a Field (Field.Control, PasswordField.Input). */
export interface FieldValueControlView extends FieldInputView {
	/** The value as the element shows it. */
	readonly serialized: string;
	/** The element shows `text`; `false` when it must show `serialized` again. */
	input(text: string, event: unknown, source: TextInputFacts): boolean;
	/** The element took focus. */
	focusIn(): void;
	/** The element lost focus showing `text`. */
	focusOut(text: string): void;
	/** The keyboard's confirm key: `readText` gives the text to validate when it validates. */
	enter(
		readText: () => string,
		source: TextInputFacts & { readonly form: LynxTypes["element"] | null },
	): void;
}

/** What the part tells `useFieldValueControl`, from its props function. */
export interface FieldValueControlOptions {
	/** Whether a form needs a value. */
	readonly required: boolean;
}

/** What `useFieldValueControl` returns. */
export interface FieldValueControl {
	/** For the element: its text and what hears it change, and its place in its field, form and label. */
	readonly props: Props;
}
