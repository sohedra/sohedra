// Toast.Close: pressing it closes its toast. The page's add button is pressed with a dispatched
// click: a toast pushes it from under a real pointer, whose hover would expand the stack.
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
});
