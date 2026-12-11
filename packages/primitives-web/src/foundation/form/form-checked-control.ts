import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { Attachment } from "svelte/attachments";
import type { FocusEventHandler, HTMLInputAttributes, MouseEventHandler } from "svelte/elements";
import { on } from "svelte/events";

import { useButton } from "../button/index.js";
import {
	attachmentProps,
	attachRef,
	createChangeEventDetails,
	dispatchSyntheticClick,
	visuallyHiddenInputProps,
} from "../kernel/index.js";
import { attachFieldInput } from "./form-field-input.js";
import { attachFocusTarget } from "./form-focus-target.js";
import { attachLabelFallback } from "./form-label-fallback.svelte.js";
import { onFormReset } from "./form-reset.js";
import type { CheckedControlView, CheckedControlOptions, CheckedControl } from "./form-types.js";
import { fieldValidationProps } from "./form-validation-props.js";

/**
 * A control whose value is a checked state (Switch, Checkbox, Radio): its field, labels, hidden
 * input and the press forwarded to it, focus and blur, and button semantics. The hidden input is
 * a props object, not a component: a component beside the element adds a hydration marker.
 */
export function useCheckedControl(
	store: CheckedControlView,
	options: () => CheckedControlOptions,
): CheckedControl {
	const field = store.field;
	const { labelable, controlId, labels } = store;

	const button = useButton(() => ({ disabled: store.disabled, native: options().native }));
	const validation = fieldValidationProps(field, labelable, store);

	// The elements, for the handlers: the visible one takes the focus the input gets, and a press on
	// the visible one is forwarded to the input.
	let root: HTMLElement | null = null;
	let input: HTMLInputElement | null = null;

	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		if (!store.interactive || (event.defaultPrevented && options().skipsPrevented)) {
			return;
		}
		// Keeps a wrapping <label> from clicking the input a second time.
		event.preventDefault();
		if (input) {
			dispatchSyntheticClick(input, event);
		}
	};
	const onfocus: FocusEventHandler<HTMLElement> = () => store.link.focus();
	const onblur: FocusEventHandler<HTMLElement> = () => store.focusOut();

	const rootAttachments = attachmentProps(
		attachRef<HTMLElement>((element) => (root = element)),
		attachFocusTarget(store.link),
	);
	const inputAttachments = attachmentProps(
		attachRef<HTMLInputElement>((element) => (input = element)),
		attachRef<HTMLInputElement>(
			(element) => (options().inputRef.value = element),
			() => options().inputRef.value,
		),
		attachCheckedInput(store, () => root),
		attachLabelFallback(labels),
		attachFieldInput(
			field,
			() => (store.inputOwner === undefined ? store.link : store.inputOwner),
			() => store.inputRegistration,
		),
	);

	return {
		get id() {
			return options().native ? controlId.value : options().rootId;
		},
		get props() {
			return { "aria-labelledby": labels.value, onclick, onfocus, onblur, ...rootAttachments };
		},
		after: (merged) => validation(button.after(merged)),
		get hidden(): HTMLInputAttributes {
			const { type, form, native, name, value, readOnly, inputValidation } = options();
			return {
				...(inputValidation === false ? undefined : validation({})),
				type,
				// Given with `checked`, so hydration keeps the server's `checked` attribute as the
				// default a native form reset restores. Before `checked`, which it would otherwise move.
				defaultChecked: store.defaultChecked,
				checked: store.checked,
				disabled: store.disabled,
				form,
				id: native ? undefined : controlId.value,
				name,
				required: store.required,
				...visuallyHiddenInputProps(Boolean(name)),
				tabindex: -1,
				"aria-hidden": "true",
				// Only when given: a `value` property set to "" would submit "" instead of "on".
				...(value !== undefined ? { value } : undefined),
				...(readOnly ? { readonly: true } : undefined),
				...inputAttachments,
			};
		},
		get unchecked(): HTMLInputAttributes {
			const { form, name, uncheckedValue } = options();
			return {
				type: "hidden",
				form,
				name,
				value: uncheckedValue,
				disabled: store.disabled,
			};
		},
		get input() {
			return input;
		},
	};
}

/**
 * The hidden input's behaviour. User changes arrive as clicks on it (forwarded or from a label):
 * the browser toggles it, then the store decides, and a refused click is canceled, which reverts
 * the input and suppresses `input` and `change`; an accepted one lets the browser fire them. A
 * state set from outside (autofill, a script) arrives as `input` or `change` with no click, and a
 * refused one is set back. A form reset restores the default.
 */
function attachCheckedInput(
	store: CheckedControlView,
	getFocusTarget: () => HTMLElement | null,
): Attachment<HTMLInputElement> {
	return (input) => {
		// Whether the browser is firing `input` then `change` for a click the store already took.
		let activating = false;

		const onNativeChange = (event: Event) => {
			if (activating) {
				activating = event.type === "input";
				return;
			}
			if (!store.inputChecked(input.checked, createChangeEventDetails(REASONS.none, event))) {
				input.checked = store.checked;
			}
		};
		const offInput = on(input, "input", onNativeChange);
		const offChange = on(input, "change", onNativeChange);

		const offClick = on(input, "click", (event) => {
			// A click canceled before it reached the input.
			if (event.defaultPrevented) {
				return;
			}
			// The click dispatched from the visible control is an implementation detail and must not
			// reach ancestors, which already received the user's click.
			event.stopPropagation();
			const details = createChangeEventDetails(REASONS.none, event);
			activating = store.setChecked(input.checked, details);
			if (!activating) {
				// Canceling reverts the native toggle only when the event is cancelable, so the input is
				// also set back to the store's value.
				event.preventDefault();
				input.checked = store.checked;
			}
		});

		const offFocus = on(input, "focus", () => {
			getFocusTarget()?.focus();
		});

		const offReset = onFormReset(input, () => {
			store.reset();
			// A function binding may have declined the reset; the input follows the store.
			input.checked = store.checked;
		});

		return () => {
			offInput();
			offChange();
			offClick();
			offFocus();
			offReset();
		};
	};
}
