// Select.Item: where focus stays after a click, and the highlight as the pointer moves onto
// another item's content.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import SelectDemo from "./fixtures/select-demo.svelte";

describe("Select.Item", () => {
	it("keeps focus where its own click handler moved it", async () => {
		await render(SelectDemo, {
			rootProps: { multiple: true, modal: false },
			itemProps: {
				onclick: () => page.getByRole("button", { name: "Outside" }).element().focus(),
			},
		});
		await userEvent.click(page.getByRole("combobox"));
		await userEvent.click(page.getByRole("option", { name: "Banana" }));

		await expect
			.element(page.getByRole("option", { name: "Banana" }))
			.toHaveAttribute("aria-selected", "true");
		await expect.element(page.getByRole("button", { name: "Outside" })).toHaveFocus();
	});

	it("keeps focus on the item typeahead moved to after the select opened with focus inside", async () => {
		await render(SelectDemo, { rootProps: { defaultOpen: true } });
		const apple = page.getByRole("option", { name: "Apple" });
		await expect.element(apple).toBeVisible();
		apple.element().focus();

		await userEvent.keyboard("che");

		await expect.element(page.getByRole("option", { name: "Cherry" })).toHaveFocus();
		await new Promise((resolve) => requestAnimationFrame(resolve));
		await expect.element(page.getByRole("option", { name: "Cherry" })).toHaveFocus();
	});

	it("keeps the highlight when the pointer moves straight onto another item's content", async () => {
		await render(SelectDemo);
		await userEvent.click(page.getByRole("combobox"));
		const apple = page.getByRole("option", { name: "Apple" });
		await expect.element(apple).toBeVisible();
		// A move over the item with a movement: Playwright's WebKit reports none for its own moves.
		dispatch(apple, "mousemove", { movementX: 4, movementY: 2 });
		await expect.element(apple).toHaveAttribute("data-highlighted");

		// The leave toward another item's text, before any move over it: no real pointer stops there.
		const bananaText = page.getByRole("option", { name: "Banana" }).element().firstElementChild;
		dispatch(apple, "pointerleave", { pointerType: "mouse", relatedTarget: bananaText });

		await expect.element(apple).toHaveAttribute("data-highlighted");
	});
});
