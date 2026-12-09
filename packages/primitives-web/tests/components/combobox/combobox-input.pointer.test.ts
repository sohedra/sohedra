// Combobox.Input (pointer): ignores the click event after mousedown when event is mousedown-only;
// delays touch opening when touchOpenDelay is set; delays touch opening from the deferred mousedown
// event path

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import ComboboxClickCombobox from "./fixtures/combobox-click-combobox.svelte";

function createMouseEvent(type: string, options: MouseEventInit = {}) {
	return new MouseEvent(type, {
		bubbles: true,
		cancelable: true,
		button: 0,
		...options,
	});
}

function createPointerEvent(type: string, pointerType: PointerEvent["pointerType"]) {
	const event = createMouseEvent(type) as PointerEvent;
	Object.defineProperty(event, "pointerType", {
		value: pointerType,
	});
	return event;
}

async function click(element: Element) {
	element.dispatchEvent(createMouseEvent("click"));
	await settle();
}

async function pressMouse(element: Element) {
	element.dispatchEvent(createPointerEvent("pointerdown", "mouse"));
	element.dispatchEvent(createMouseEvent("mousedown"));
	element.dispatchEvent(createMouseEvent("click"));
	await settle();
}

const floating = () => page.getByTestId("floating").query();

describe("useClick", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it("ignores the click event after mousedown when event is mousedown-only", async () => {
		await render(ComboboxClickCombobox);

		const button = page.getByTestId("reference").element();

		await pressMouse(button);
		expect(floating()).toBeInTheDocument();

		await click(button);
		expect(floating()).toBeInTheDocument();
	});

	it("delays touch opening when touchOpenDelay is set", async () => {
		vi.useFakeTimers();

		await render(ComboboxClickCombobox);

		const button = page.getByTestId("reference").element();

		button.dispatchEvent(createPointerEvent("pointerdown", "touch"));
		button.dispatchEvent(createMouseEvent("mousedown"));
		button.dispatchEvent(createMouseEvent("click"));
		await settle();

		expect(floating()).not.toBeInTheDocument();

		vi.advanceTimersByTime(100);
		await settle();

		expect(floating()).toBeInTheDocument();
	});

	it("delays touch opening from the deferred mousedown event path", async () => {
		vi.useFakeTimers();

		const frameCallbacks: FrameRequestCallback[] = [];
		vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
			frameCallbacks.push(callback);
			return frameCallbacks.length;
		});

		await render(ComboboxClickCombobox, { element: "div" });

		const button = page.getByTestId("reference").element();

		button.dispatchEvent(createPointerEvent("pointerdown", "touch"));
		button.dispatchEvent(createMouseEvent("mousedown"));
		button.dispatchEvent(createMouseEvent("click"));
		await settle();

		expect(floating()).not.toBeInTheDocument();

		frameCallbacks.splice(0).forEach((callback) => callback(0));
		await settle();

		expect(floating()).not.toBeInTheDocument();

		vi.advanceTimersByTime(100);
		await settle();

		expect(floating()).toBeInTheDocument();
	});
});
