// Toast.Content: its `data-behind` mark while another toast sits in front, and `data-expanded`
// while the viewport is hovered. The page's add button is pressed with a dispatched click: a toast
// pushes it from under a real pointer, whose hover would expand the stack.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ToastContentApp from "./fixtures/toast-content-app.svelte";
import ToastWithProvider from "./fixtures/toast-with-provider.svelte";

describe("Toast.Content", () => {
	it("marks content behind the frontmost toast with data-behind", async () => {
		await render(ToastWithProvider, { app: ToastContentApp });

		const add = page.getByRole("button", { name: "add" });
		dispatch(add, "click");
		dispatch(add, "click");

		// The newest toast is at the front; the older one sits behind it.
		await expect.element(page.getByTestId("content-toast-2")).not.toHaveAttribute("data-behind");
		await expect.element(page.getByTestId("content-toast-1")).toHaveAttribute("data-behind");
	});

	it("reflects the expanded state when the viewport is hovered", async () => {
		await render(ToastWithProvider, { app: ToastContentApp });

		dispatch(page.getByRole("button", { name: "add" }), "click");

		const content = page.getByTestId("content-toast-1");
		await expect.element(content).not.toHaveAttribute("data-expanded");

		// The mouseenter alone, which no real hover sends without the pointer events around it.
		dispatch(page.getByTestId("viewport"), "mouseenter");
		await expect.element(content).toHaveAttribute("data-expanded");
	});
});
