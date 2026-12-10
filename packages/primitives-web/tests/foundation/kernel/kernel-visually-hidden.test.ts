// The visually hidden styles: an element that is not a control's input sits 1px tall just above the
// viewport; a named control's input sits 1px beside the control; an unnamed one has no size at the
// viewport's corner until it fails validation.
import { afterEach, describe, expect, it } from "vitest";

import { visuallyHidden, visuallyHiddenInputProps } from "#lib/foundation/kernel/index.js";

afterEach(() => {
	document.body.innerHTML = "";
});

/** An input in a positioned box at (40, 40), with the props of a hidden control input. */
function hiddenInput(named: boolean): HTMLInputElement {
	const box = document.createElement("div");
	box.style.cssText = "position: absolute; top: 40px; left: 40px; width: 20px; height: 20px";
	const input = document.createElement("input");
	const { style, oninvalid } = visuallyHiddenInputProps(named);
	input.style.cssText = style ?? "";
	if (oninvalid) {
		// Boundary: Svelte types the handler with the element as `currentTarget`, which a listener
		// on that element gets.
		input.addEventListener("invalid", oninvalid as EventListener);
	}
	box.append(input);
	document.body.append(box);
	return input;
}

describe("visuallyHidden", () => {
	it("sits 1px tall just above the viewport", () => {
		const element = document.createElement("span");
		element.style.cssText = visuallyHidden;
		document.body.append(element);

		expect(element.getBoundingClientRect()).toMatchObject({
			top: -1,
			left: 0,
			width: 1,
			height: 1,
		});
	});
});

describe("visuallyHiddenInputProps", () => {
	it("puts a named input 1px beside its control", () => {
		const input = hiddenInput(true);

		expect(getComputedStyle(input).position).toBe("absolute");
		expect(input.getBoundingClientRect()).toMatchObject({ top: 39, left: 39, width: 1, height: 1 });
	});

	it("pins an unnamed input with no size to the viewport's corner", () => {
		const input = hiddenInput(false);

		expect(getComputedStyle(input).position).toBe("fixed");
		expect(input.getBoundingClientRect()).toMatchObject({ top: 0, left: 0, width: 0, height: 0 });
	});

	it("grows an unnamed input to 1px once it fails validation", () => {
		const input = hiddenInput(false);
		input.required = true;

		expect(input.checkValidity()).toBe(false);

		expect(input.getBoundingClientRect()).toMatchObject({ width: 1, height: 1 });
	});
});
