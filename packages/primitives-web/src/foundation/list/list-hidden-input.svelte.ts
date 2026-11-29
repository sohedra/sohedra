import type {
	FieldControlLink,
	FieldRootView,
	LabelableView,
} from "@sohedra/primitives-core/foundation/form";
import { type Bound, watch } from "@sohedra/primitives-core/foundation/kernel";
import { BROWSER } from "esm-env";
import { flushSync } from "svelte";
import type { Attachment } from "svelte/attachments";
import type { FormEventHandler, HTMLInputAttributes } from "svelte/elements";

import { attachFieldInput, fieldValidationProps, onFormReset } from "../form/index.js";
import {
	attachmentProps,
	attachRef,
	visuallyHidden,
	visuallyHiddenInput,
	type WebTypes,
} from "../kernel/index.js";

/** What a list's hidden inputs read of its value. The names are the value store's own. */
export interface ListHiddenInputSelection {
	readonly link: FieldControlLink<WebTypes>;
	readonly multiple: boolean;
	readonly hasSelectedValue: boolean;
	/** The single input's value. */
	readonly serializedValue: string;
	/** The single input's default, which the browser's own form reset restores. */
	readonly serializedDefaultValue: string;
	/** The values a multiple list submits, one input each. */
	readonly serializedValues: readonly string[];
	/** Counts the user's accepted changes: each one fires `input` and `change` on the input. */
	readonly userChanges: number;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** What a list's hidden inputs read of its store. A part hands its store over as it is. */
export interface ListHiddenInputView {
	readonly field: FieldRootView<WebTypes>;
	readonly labelable: LabelableView;
	readonly selection: ListHiddenInputSelection;
	readonly collection: { label(index: number): string | undefined };
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly required: boolean;
	/** The submitted name. */
	readonly formName: string | undefined;
	/** The single input's id, for a native label. */
	readonly hiddenInputId: string | undefined;
	/** The trigger, which takes the focus a form gives the input. */
	readonly triggerElement: Element | null;
	/** Mounts the items, hidden, so a text set from outside can be matched against their labels. */
	forceMountItems(): void;
	/**
	 * A text was set on the input from outside: `false` when the input must show the store's
	 * value again. `labelAt` reads an item's rendered label.
	 */
	inputText(text: string, labelAt: (index: number) => string | undefined, event: Event): boolean;
}

/** What `useListHiddenInput` reads, from the part's options function. */
export interface ListHiddenInputOptions {
	/** The `form` prop: the form the inputs belong to, by id. */
	readonly form: string | undefined;
	/** The `autoComplete` prop. */
	readonly autoComplete: HTMLInputAttributes["autocomplete"] | undefined;
	/** `bind:inputRef`: the single input. */
	readonly inputRef: Bound<HTMLInputElement | null | undefined>;
}

/** What `useListHiddenInput` returns. */
export interface ListHiddenInput {
	/** For the single input, which holds the value for forms and native validation. */
	readonly input: HTMLInputAttributes;
	/** The values a named multiple list submits, one input each. */
	readonly values: readonly string[];
	/** For each input of {@link values}, which takes its value beside these. */
	readonly each: HTMLInputAttributes;
}

/**
 * A list popup's hidden inputs: one that holds the value for forms and native validation, takes
 * a text set from outside (autofill, a script) and passes a form's focus to the trigger; and, for
 * a named multiple list, one per selected value. The user's changes fire bubbling `input` and
 * `change` on the single input, as a native field's do; a value the app sets fires nothing.
 */
export function useListHiddenInput(
	store: ListHiddenInputView,
	options: () => ListHiddenInputOptions,
): ListHiddenInput {
	const selection = store.selection;
	const validation = fieldValidationProps(store.field, store.labelable, store);

	const onfocus = () => {
		(store.triggerElement as HTMLElement | null)?.focus({ focusVisible: true } as FocusOptions);
	};

	// A text set from outside comes as `input` and `change`; one equal to the value is no change,
	// and a refused or canceled one is set back.
	const onTextSet: FormEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		if (input.value === selection.serializedValue) {
			return;
		}
		if (!event.defaultPrevented && !store.disabled && !store.readOnly) {
			// The items mount (hidden) so their labels can be matched: flushed to read them now.
			store.forceMountItems();
			flushSync();
			store.inputText(input.value, (index) => store.collection.label(index), event);
		}
		// Flushed so the input's value can be compared with the store's now.
		flushSync();
		if (input.value !== selection.serializedValue) {
			input.value = selection.serializedValue;
		}
	};

	// Keeps the input's value and default in step with the store, fires a user change's events,
	// and follows form resets.
	const attachValue: Attachment<HTMLInputElement> = (input) => {
		// Native validity sees a value the app set before the field's change watcher reads it.
		$effect.pre(() => {
			// Before the value: while the input is untouched, its value follows its default.
			const defaultValue = selection.serializedDefaultValue;
			if (input.defaultValue !== defaultValue) {
				input.defaultValue = defaultValue;
			}
			const value = selection.serializedValue;
			if (input.value !== value) {
				input.value = value;
			}
		});
		// A user's accepted change reaches the input as a native field's does.
		watch(
			() => selection.userChanges,
			() => {
				input.dispatchEvent(new Event("input", { bubbles: true }));
				input.dispatchEvent(new Event("change", { bubbles: true }));
			},
			{ lazy: true },
		);
		return onFormReset(input, () => selection.reset());
	};

	const attachments = attachmentProps<HTMLInputElement>(
		attachRef<HTMLInputElement>(
			(element) => (options().inputRef.value = element),
			() => options().inputRef.value,
		),
		attachValue,
		attachFieldInput(store.field, selection.link),
	);

	return {
		get input(): HTMLInputAttributes {
			const multiple = selection.multiple;
			const name = store.formName;
			return {
				...validation({}),
				onfocus,
				oninput: onTextSet,
				onchange: onTextSet,
				id: store.hiddenInputId,
				form: options().form,
				name: multiple ? undefined : name,
				autocomplete: options().autoComplete,
				// The server renders the value; in the browser the attachment owns it.
				...(BROWSER ? undefined : { value: selection.serializedValue }),
				disabled: store.disabled,
				required: store.required && !(multiple && selection.hasSelectedValue),
				readonly: store.readOnly,
				"aria-hidden": "true",
				tabindex: -1,
				style: name ? visuallyHiddenInput : visuallyHidden,
				...attachments,
			};
		},
		get values() {
			return selection.multiple && store.formName ? selection.serializedValues : [];
		},
		get each(): HTMLInputAttributes {
			return {
				type: "hidden",
				form: options().form,
				name: store.formName,
				disabled: store.disabled,
			};
		},
	};
}
