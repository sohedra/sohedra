// A control's form side: the visually hidden input a control keeps its value in, a value given to
// an input no real input reaches, the events an input announces, a field validator whose results
// the test hands back, and text pasted into a control.
import { flushSync } from "svelte";
import type { Locator } from "vitest/browser";

/**
 * The hidden `<input>` of `type` that a control renders inside `container`: a checked control's
 * checkbox or radio, or a list's text input.
 */
export function hiddenInput(
	container: ParentNode,
	type: "checkbox" | "radio" | "text" = "checkbox",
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
