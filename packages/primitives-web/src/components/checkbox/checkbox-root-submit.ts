import { ownerWindow } from "../../foundation/kernel/index.js";

/** The button a browser clicks for a form's implicit submission (Enter in a field). */
type DefaultFormSubmitter = HTMLButtonElement | HTMLInputElement;

/**
 * The default button a browser uses for implicit form submission, so a custom control can mirror
 * native Enter: clicking it keeps the submitter's click event, `SubmitEvent.submitter` and its
 * attributes. Follows `form.elements`, which includes controls associated through `form`. A
 * disabled default button is returned too: clicking it does nothing, as implicit submission does.
 */
function getDefaultFormSubmitter(form: HTMLFormElement | null): DefaultFormSubmitter | null {
	if (!form) {
		return null;
	}
	for (const candidate of form.elements) {
		const tagName = candidate.tagName;
		if (tagName === "BUTTON" || tagName === "INPUT") {
			// Boundary: `form.elements` yields `Element`; a BUTTON or INPUT tag is one of the two.
			const button = candidate as DefaultFormSubmitter;
			// `input[type="image"]` is left out: Chromium omits it from `form.elements`.
			if (button.type === "submit") {
				return button;
			}
		}
	}
	return null;
}

/**
 * Enter on a checkbox submits its form, as on a native checkbox, by clicking the form's default
 * button once the event has propagated. A `preventDefault()` during propagation (an ancestor's)
 * opts out; the native default (a button's activation) is canceled without showing as
 * `defaultPrevented` to ancestors, so they can still opt out.
 */
export function submitFormOnEnter(
	event: KeyboardEvent & { readonly currentTarget: EventTarget & Element },
	form: HTMLFormElement | null,
): void {
	const nativePreventDefault = event.preventDefault;
	let preventedDuringPropagation = false;
	nativePreventDefault.call(event);
	Object.defineProperties(event, {
		preventDefault: {
			configurable: true,
			value() {
				preventedDuringPropagation = true;
				nativePreventDefault.call(event);
			},
		},
		defaultPrevented: { configurable: true, get: () => preventedDuringPropagation },
	});
	ownerWindow(event.currentTarget).queueMicrotask(() => {
		Reflect.deleteProperty(event, "preventDefault");
		Reflect.deleteProperty(event, "defaultPrevented");
		if (!preventedDuringPropagation) {
			getDefaultFormSubmitter(form)?.click();
		}
	});
}
