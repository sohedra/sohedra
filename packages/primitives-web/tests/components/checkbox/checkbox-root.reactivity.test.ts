// How Checkbox.Root watches the document for a native label linked to its hidden input: changes
// that can't affect a label cost it no check, and a label added later still names it.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { nextTask } from "../../kit/kit-frames.js";
import CheckboxMany from "./fixtures/checkbox-many.svelte";

/** Counts reads of the hidden inputs' `labels`: one per label check of a control. */
function countLabelChecks() {
	const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "labels")!;
	const counter = { count: 0 };
	Object.defineProperty(HTMLInputElement.prototype, "labels", {
		...descriptor,
		get(this: HTMLInputElement) {
			counter.count += 1;
			return descriptor.get!.call(this);
		},
	});
	return {
		counter,
		restore: () => Object.defineProperty(HTMLInputElement.prototype, "labels", descriptor),
	};
}

describe("Checkbox.Root", () => {
	describe("with a native label added later", () => {
		it("checks none of its controls for changes that can't affect a label", async () => {
			const screen = await render(CheckboxMany, { count: 20 });
			const sink = screen.getByTestId("sink").element();
			const { counter, restore } = countLabelChecks();
			try {
				sink.append(document.createElement("div"));
				sink.append(document.createElement("span"));
				sink.firstElementChild!.id = "renamed";
				// The observer's records are delivered before the next task.
				await nextTask();

				expect(counter.count).toBe(0);
			} finally {
				restore();
			}
		});

		it("is named by it, and the other controls are not", async () => {
			const screen = await render(CheckboxMany, { count: 3 });
			const label = document.createElement("label");
			label.htmlFor = "many-1";
			label.textContent = "Second";
			screen.getByTestId("sink").element().append(label);
			flushSync();

			await expect.element(screen.getByRole("checkbox").nth(1)).toHaveAccessibleName("Second");
			await expect
				.element(screen.getByRole("checkbox").nth(0))
				.not.toHaveAttribute("aria-labelledby");
		});
	});
});
