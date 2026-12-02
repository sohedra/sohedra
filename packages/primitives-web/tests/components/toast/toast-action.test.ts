// Toast.Action: its click handler, the props a toast carries for it, and when it renders at all.
// The page's add button is pressed with a dispatched click: a toast pushes it from under a real
// pointer, whose hover would expand the stack.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ToastActionRender from "./fixtures/toast-action-render.svelte";
import ToastDemo from "./fixtures/toast-demo.svelte";
import ToastListApp from "./fixtures/toast-list-app.svelte";

const toast = { id: "test", title: "title" };
const add = () => page.getByRole("button", { name: "add" });

describe("Toast.Action", () => {
	it("performs an action when clicked", async () => {
		const onclick = vi.fn();
		await render(ToastListApp, {
			options: { title: "title", actionProps: { children: "action", onclick } },
		});

		dispatch(add(), "click");
		await expect.element(page.getByTestId("action")).toBeVisible();
		expect(onclick).not.toHaveBeenCalled();

		await userEvent.click(page.getByTestId("action"));

		expect(onclick).toHaveBeenCalledTimes(1);
	});

	it("forwards actionProps to the button", async () => {
		await render(ToastDemo);

		dispatch(add(), "click");

		await expect.element(page.getByTestId("action")).toBeVisible();
		expect(page.getByTestId("action").element().id).toBe("action");
	});

	it("does not render if it has no children", async () => {
		await render(ToastListApp, { options: { actionProps: { children: undefined } } });

		dispatch(add(), "click");

		await expect.element(page.getByTestId("root")).toBeInTheDocument();
		expect(page.getByTestId("action").query()).toBe(null);
	});

	describe("prop: render", () => {
		it("renders content passed through the render prop", async () => {
			await render(ToastActionRender, { toast, variant: "content" });

			expect(page.getByText("render prop action").query()).not.toBe(null);
		});

		// A render snippet with no content of its own stays mounted and hidden while it is empty: a
		// snippet can't be inspected, so the element waits for content to arrive.
		it("does not render a childless render prop when there is no action content", async () => {
			await render(ToastActionRender, { toast, variant: "childless-testid" });

			await expect.element(page.getByTestId("action-render")).toHaveAttribute("hidden");
			expect(page.getByRole("button").query()).toBe(null);
		});

		it("renders the toast action content through a childless render prop", async () => {
			await render(ToastActionRender, {
				toast: { id: "test", actionProps: { children: "Undo" } },
				variant: "childless",
			});

			expect(page.getByText("Undo").query()).not.toBe(null);
		});
	});
});
