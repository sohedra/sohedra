import type { HTMLInputAttributes } from "svelte/elements";

const BASE = "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0; padding: 0";

/**
 * Hides an element visually, out of the layout flow, just above the viewport: many 1px fixed
 * elements inside it can make Chrome drop frames.
 */
export const visuallyHidden = `${BASE}; width: 1px; height: 1px; position: fixed; margin: 0; top: -1px; left: 0`;

/** Hides a form input visually, positioned so native validation bubbles point near it. */
export const visuallyHiddenInput = `${BASE}; width: 1px; height: 1px; margin: -1px; position: absolute`;

// Zero size, so Chrome gives no compositor layer to each fixed input; at the viewport's corner, so
// focusing it never scrolls the page.
const UNNAMED_INPUT = `${BASE}; width: 0; height: 0; position: fixed; margin: 0; top: 0; left: 0`;

// Chrome shows no validation message for a zero-size input, and `invalid` comes just before it.
const growOnInvalid: HTMLInputAttributes["oninvalid"] = (event) => {
	event.currentTarget.style.width = "1px";
	event.currentTarget.style.height = "1px";
};

/**
 * The style that hides a control's input: a named one beside the control
 * ({@link visuallyHiddenInput}), an unnamed one at zero size in the viewport's corner, which grows
 * to 1px once it fails validation so the browser can show its message.
 */
export function visuallyHiddenInputProps(named: boolean): HTMLInputAttributes {
	return named
		? { style: visuallyHiddenInput }
		: { style: UNNAMED_INPUT, oninvalid: growOnInvalid };
}
