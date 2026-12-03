// Toast.Close: pressing it closes its toast, and it is hidden from assistive technology while the
// stack is collapsed. The add button gets a dispatched click: a real pointer would hover the stack.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import ToastDemo from "./fixtures/toast-demo.svelte";

describe("Toast.Close", () => {
	it("closes the toast when clicked", async () => {
		await render(ToastDemo);

		dispatch(page.getByRole("button", { name: "add" }), "click");
		await expect.element(page.getByTestId("title")).toBeInTheDocument();
		expect(page.getByTestId("title").query()).not.toBe(null);

		// Focus in the viewport as a keyboard user's expands the stack, which shows the close button.
		focusVisibly(page.getByTestId("viewport").element());

		await userEvent.click(page.getByRole("button", { name: "close-press" }));

		await expect.poll(() => page.getByTestId("title").query()).toBe(null);
	});

	it("is hidden from assistive technology while collapsed, unless it has focus", async () => {
		await render(ToastDemo);

		dispatch(page.getByRole("button", { name: "add" }), "click");
		const close = page.getByRole("button", { name: "close-press", includeHidden: true });
		await expect.element(close).toHaveAttribute("aria-hidden", "true");

		(close.element() as HTMLElement).focus();
		await expect.element(close).toHaveAttribute("aria-hidden", "false");

		(close.element() as HTMLElement).blur();
		await expect.element(close).toHaveAttribute("aria-hidden", "true");

		focusVisibly(page.getByTestId("viewport").element());
		await expect.element(close).toHaveAttribute("aria-hidden", "false");
	});
});
