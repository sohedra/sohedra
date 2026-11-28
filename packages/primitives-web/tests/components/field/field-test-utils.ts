// Synchronous event helpers for the Field, Form and Switch tests: each dispatches the event, then
// flushes Svelte's pending updates and effects.
import { flushSync } from "svelte";
import { page } from "vitest/browser";

/** The element behind a test id. */
export function byTestId<E extends HTMLElement = HTMLElement>(testId: string): E {
	return page.getByTestId(testId).element() as E;
}

/** Sets the input's value and fires `input`. */
export function change(input: HTMLElement, value: string) {
	(input as HTMLInputElement).value = value;
	input.dispatchEvent(new Event("input", { bubbles: true }));
	flushSync();
}

/** Focuses the element for real. */
export function focus(element: HTMLElement) {
	element.focus();
	flushSync();
}

/** Blurs the element for real. */
export function blur(element: HTMLElement) {
	element.blur();
	flushSync();
}

/** Clicks the element. */
export function click(element: HTMLElement) {
	element.click();
	flushSync();
}

/** Lets pending promises settle, then flushes Svelte. */
export async function flushMicrotasks() {
	for (let i = 0; i < 10; i += 1) {
		await Promise.resolve();
	}
	flushSync();
}

/** A validator whose results the test resolves by value. */
export function createDeferredValidator() {
	const resolvers: Array<(value: string | null) => void> = [];
	const byValue: Record<string, (value: string | null) => void> = {};
	const validate = (value: unknown) =>
		new Promise<string | null>((resolve) => {
			resolvers.push(resolve);
			byValue[String(value)] = resolve;
		});
	return { validate, resolvers, byValue };
}
