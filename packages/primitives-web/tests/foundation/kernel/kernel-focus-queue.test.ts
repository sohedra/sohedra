// enqueueFocus: a focus queued for the next frame, one pending per element, so two callers that
// queue focus on different elements in one frame don't cancel each other.
import { afterEach, describe, expect, it } from "vitest";

import { enqueueFocus } from "#lib/foundation/kernel/index.js";

import { nextFrame } from "../../kit/kit-frames.js";

function button(name: string): HTMLButtonElement {
	const element = document.createElement("button");
	element.textContent = name;
	document.body.append(element);
	return element;
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("enqueueFocus", () => {
	it("doesn't cancel a focus queued for another element", async () => {
		const first = button("First");
		const second = button("Second");
		const focused: string[] = [];
		first.addEventListener("focus", () => focused.push("First"));
		second.addEventListener("focus", () => focused.push("Second"));

		enqueueFocus(first);
		enqueueFocus(second);
		await nextFrame();

		expect(focused).toEqual(["First", "Second"]);
	});

	it("replaces a focus queued earlier for the same element", async () => {
		const target = button("Target");
		let focuses = 0;
		target.addEventListener("focus", () => {
			focuses += 1;
			target.blur();
		});

		enqueueFocus(target);
		enqueueFocus(target);
		await nextFrame();

		expect(focuses).toBe(1);
	});

	it("cancels only its own request", async () => {
		const first = button("First");
		const second = button("Second");
		const cancelFirst = enqueueFocus(first);
		enqueueFocus(second);
		cancelFirst();
		await nextFrame();

		expect(document.activeElement).toBe(second);
	});
});
