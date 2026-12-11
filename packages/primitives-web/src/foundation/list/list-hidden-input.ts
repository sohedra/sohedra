import { isHiddenInputNeeded } from "@sohedra/primitives-core/foundation/list";
import { BROWSER } from "esm-env";
import { flushSync } from "svelte";
import type { HTMLInputAttributes } from "svelte/elements";

import { useFieldNativeInput } from "../form/index.js";
import { attachmentProps, attachRef, visuallyHiddenInputProps } from "../kernel/index.js";
import type { ListHiddenInputView, ListHiddenInputOptions, ListHiddenInput } from "./list-types.js";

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
