import type {
	FieldControlLink,
	FieldRootView,
	LabelableView,
} from "@sohedra/primitives-core/foundation/form";
import type { Bound, UserChanges } from "@sohedra/primitives-core/foundation/kernel";
import { isHiddenInputNeeded } from "@sohedra/primitives-core/foundation/list";
import { BROWSER } from "esm-env";
import { flushSync } from "svelte";
import type { HTMLInputAttributes } from "svelte/elements";

import { useFieldNativeInput } from "../form/index.js";
import {
	attachmentProps,
	attachRef,
	visuallyHiddenInputProps,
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
	/** The user's accepted changes: each one fires `input` and `change` on the input. */
	readonly userChanges: UserChanges;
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
	/**
	 * The list's own name when another input submits the value under it (an autocomplete's): the
	 * single input stays form-ready for it. `formName` when unset.
	 */
	readonly ownName?: string | undefined;
	/** The single input's id, for a native label. */
	readonly hiddenInputId: string | undefined;
	/** The trigger, which takes the focus a form gives the input. */
	readonly triggerElement: Element | null;
	/**
	 * Mounts the items, hidden, so `text`, set from outside, can be matched against their labels.
	 * A list may skip it when its data already names the text.
	 */
	forceMountItems(text: string): void;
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
 * a named multiple list, one per selected value. The single input is `type="hidden"` while the
 * list takes no part in a form, and its `focus()` still moves focus to the trigger. The user's
 * changes fire bubbling `input` and `change` on the single input, as a native field's do; a value
 * the app sets fires nothing.
 */
export function useListHiddenInput(
	store: ListHiddenInputView,
	options: () => ListHiddenInputOptions,
): ListHiddenInput {
	const selection = store.selection;
	// The single input holds the value for forms and native validation, announces the user's
	// changes and takes a text set from outside: one equal to the value is no change.
	const native = useFieldNativeInput(
		{
			field: store.field,
			labelable: store.labelable,
			link: selection.link,
			get disabled() {
				return store.disabled;
			},
			reset: () => selection.reset(),
		},
		{
			value: () => selection.serializedValue,
			defaultValue: () => selection.serializedDefaultValue,
			changes: selection.userChanges,
			set: (input, event) => {
				if (input.value === selection.serializedValue) {
					return;
				}
				if (!event.defaultPrevented && !store.disabled && !store.readOnly) {
					// The items mount (hidden) so their labels can be matched: flushed to read them now.
					store.forceMountItems(input.value);
					flushSync();
					store.inputText(input.value, (index) => store.collection.label(index), event);
				}
				// Flushed so the input's value can be compared with the store's now.
				flushSync();
			},
		},
	);

	const onfocus = () => {
		(store.triggerElement as HTMLElement | null)?.focus({ focusVisible: true } as FocusOptions);
	};

	// A `type="hidden"` input takes no focus, so `inputRef.focus()` (a form library showing an
	// invalid field) goes to the trigger directly.
	const forwardFocus = (element: HTMLInputElement) => {
		element.focus = onfocus;
		return () => {
			Reflect.deleteProperty(element, "focus");
		};
	};

	const attachments = {
		...attachmentProps<HTMLInputElement>(
			attachRef<HTMLInputElement>(
				(element) => (options().inputRef.value = element),
				() => options().inputRef.value,
			),
			forwardFocus,
		),
		...native.attachments,
	};

	return {
		get input(): HTMLInputAttributes {
			const multiple = selection.multiple;
			const name = store.formName;
			const autoComplete = options().autoComplete;
			const needed = isHiddenInputNeeded({
				inField: !store.field.isNull,
				name: store.ownName ?? name,
				autoComplete: autoComplete ?? undefined,
				required: store.required,
			});
			return {
				...native.after({}),
				type: needed ? undefined : "hidden",
				onfocus,
				oninput: native.onValueSet,
				onchange: native.onValueSet,
				id: store.hiddenInputId,
				form: options().form,
				name: multiple ? undefined : name,
				autocomplete: autoComplete,
				// The server renders the value; in the browser the attachment owns it.
				...(BROWSER ? undefined : { value: selection.serializedValue }),
				disabled: store.disabled,
				required: store.required && !(multiple && selection.hasSelectedValue),
				readonly: store.readOnly,
				"aria-hidden": "true",
				tabindex: -1,
				...visuallyHiddenInputProps(Boolean(name)),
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
