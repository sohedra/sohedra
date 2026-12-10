// Toast.Provider props: a changed timeout or limit reaches toasts a descendant adds in its first
// effect and those added later. Time is fake where it is behavior; clicks are dispatched.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastDemo from "./fixtures/toast-demo.svelte";
import ToastProviderApp from "./fixtures/toast-provider-app.svelte";

describe("Toast.Provider", () => {
	useFakeTime();

	it("syncs a changed timeout before descendant layout effects", async () => {
		const onClose = vi.fn();

		const screen = await render(ToastProviderApp, {
			timeout: 5000,
			active: false,
			toasts: [{ id: "toast", title: "Toast", onClose }],
		});

		await screen.rerender({ timeout: 1000, active: true });

		await rest(999);
		expect(onClose).not.toHaveBeenCalled();

		await rest(2);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("syncs a changed limit before descendant layout effects", async () => {
		const observeToasts = vi.fn();

		const screen = await render(ToastProviderApp, {
			limit: 3,
			active: false,
			toasts: [
				{ id: "first", title: "First", timeout: 0 },
				{ id: "second", title: "Second", timeout: 0 },
			],
			observe: observeToasts,
		});

		await screen.rerender({ limit: 1, active: true });

		expect(observeToasts).toHaveBeenCalledWith([
			{ id: "second", limited: false },
			{ id: "first", limited: true },
		]);
	});

	it("adds a toast with its parts and closes it after the timeout", async () => {
		await render(ToastDemo);
		dispatch(page.getByRole("button", { name: "add" }), "click");
		const root = page.getByTestId("root").element();
		expect(root).toHaveAttribute("role", "dialog");
		expect(page.getByTestId("title").element()).toHaveTextContent("title");
		expect(page.getByTestId("description").element()).toHaveTextContent("description");
		expect(page.getByTestId("action").element()).toHaveTextContent("action");
		expect(root).toHaveAttribute("aria-labelledby", page.getByTestId("title").element().id);
		expect(root.style.getPropertyValue("--toast-index")).toBe("0");

		await rest(5000);

		expect(page.getByTestId("root").query()).toBeNull();
	});
});
