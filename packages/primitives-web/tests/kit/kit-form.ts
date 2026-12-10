// A control's form side: its hidden input, inputs by value or name, values and edits no real input
// makes, the events an input announces, a form's submitted entries, a field validator whose
// results the test hands back, and text pasted into a control.
import { flushSync } from "svelte";
import { vi } from "vitest";
import type { Locator } from "vitest/browser";

/**
 * The hidden `<input>` of `type` that a control renders inside `container`: a checked control's
 * checkbox or radio, or a list's text input (`hidden` while it takes no part in a form).
 */
export function hiddenInput(
	container: ParentNode,
	type: "checkbox" | "radio" | "text" | "hidden" = "checkbox",
): HTMLInputElement {
	const input =
		Array.from(container.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]')).find(
			(candidate) => candidate.type === type,
		) ?? null;
	if (input === null) {
		throw new Error(`No hidden ${type} input is rendered inside the container.`);
	}
	return input;
}

/** Every `<input>` in the document whose current value is `value`, hidden ones included. */
export function inputsByValue(value: string): HTMLInputElement[] {
	return Array.from(document.querySelectorAll("input")).filter((input) => input.value === value);
}

/** The one `<input>` in the document whose current value is `value`, hidden or not. */
export function inputByValue(value: string): HTMLInputElement {
	const inputs = inputsByValue(value);
	const [input] = inputs;
	if (input === undefined || inputs.length > 1) {
		throw new Error(`Expected one input with the value "${value}", found ${inputs.length}.`);
	}
	return input;
}

/** The one `<input>` in the document named `name`, hidden or not. */
export function namedInput(name: string): HTMLInputElement {
	const inputs = document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`);
	const [input] = inputs;
	if (input === undefined || inputs.length > 1) {
		throw new Error(`Expected one input named "${name}", found ${inputs.length}.`);
	}
	return input;
}

/**
 * An `onsubmit` handler that cancels the submission and returns the form's entry named `name`, so
 * `spy.mock.results` holds what each submission carried.
 */
export function formDataSpy(name: string) {
	return vi.fn((event: SubmitEvent) => {
		event.preventDefault();
		const form = event.currentTarget;
		return form instanceof HTMLFormElement ? new FormData(form).get(name) : null;
	});
}

/**
 * Sets `target`'s value to `value` and dispatches `change`, as assistive technology or a script
 * changes an input no real input reaches (a slider's visually hidden range input). Returns `false`
 * when a listener cancelled the event.
 */
export function changeValue(target: Element | Locator, value: string | number): boolean {
	const input = ("element" in target ? target.element() : target) as HTMLInputElement;
	input.value = String(value);
	const result = input.dispatchEvent(new Event("change", { bubbles: true }));
	flushSync();
	return result;
}

/**
 * Sets `target`'s value to `value` and dispatches a bubbling `input` event with `init`, as an edit
 * no keystroke makes (a paste, an autocorrection). Returns `false` when a listener cancelled it.
 */
export function enterValue(
	target: Element | Locator,
	value: string,
	init: InputEventInit = {},
): boolean {
	const input = "element" in target ? target.element() : target;
	if (!(input instanceof HTMLInputElement)) {
		throw new TypeError(`Expected an <input>, got <${input.localName}>.`);
	}
	input.value = value;
	const result = input.dispatchEvent(
		new InputEvent("input", { bubbles: true, composed: true, ...init }),
	);
	flushSync();
	return result;
}

/**
 * Records each `input` and `change` event that bubbles from `input` to its form, as the event's
 * type and the input's value then (`"input 5"`).
 */
export function recordInputEvents(input: HTMLInputElement): string[] {
	const form = input.form;
	if (form === null) {
		throw new Error("The input belongs to no form, so its events can't be heard bubbling.");
	}
	const events: string[] = [];
	const record = (event: Event) => {
		if (event.target === input) {
			events.push(`${event.type} ${input.value}`);
		}
	};
	form.addEventListener("input", record);
	form.addEventListener("change", record);
	return events;
}

/**
 * A validator that returns a promise per call, resolved by the test: `resolvers` in call order,
 * `byValue` by the value it was called with.
 */
export function deferredValidator(): {
	validate: (value: unknown) => Promise<string | null>;
	resolvers: Array<(result: string | null) => void>;
	byValue: Record<string, (result: string | null) => void>;
} {
	const resolvers: Array<(result: string | null) => void> = [];
	const byValue: Record<string, (result: string | null) => void> = {};
	const validate = (value: unknown) =>
		new Promise<string | null>((resolve) => {
			resolvers.push(resolve);
			byValue[String(value)] = resolve;
		});
	return { validate, resolvers, byValue };
}

/**
 * Pastes `text` into `target` as the clipboard gives it, as `text/plain`. No real input carries
 * clipboard data in the tests, so the `paste` event is dispatched; `null` pastes an event with no
 * clipboard data. Returns `false` when a listener cancelled it.
 */
export function pasteText(target: Element | Locator, text: string | null): boolean {
	const element = "element" in target ? target.element() : target;
	const event = new Event("paste", { bubbles: true, cancelable: true });
	Object.defineProperty(event, "clipboardData", {
		value:
			text === null ? null : { getData: (type: string) => (type === "text/plain" ? text : "") },
	});
	const result = element.dispatchEvent(event);
	flushSync();
	return result;
}
