// useToastManager's update and close, and the Provider's timeout and limit props reaching the
// toasts. Time is fake; clicks are dispatched.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { UseToastManagerReturnValue } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastManagerApp from "./fixtures/toast-manager-app.svelte";

type Manager = UseToastManagerReturnValue;

describe("useToast", () => {
	describe("update", () => {
		useFakeTime();

		it("updates the toast", async () => {
			let id: string | null = null;

			await render(ToastManagerApp, {
				list: "title",
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							id = add({ title: "test" });
						},
					},
					{
						label: "update",
						onclick: ({ update }: Manager) => {
							if (id) {
								update(id, { title: "updated" });
							}
						},
					},
				],
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("title").element()).toHaveTextContent("test");

			const updateButton = page.getByRole("button", { name: "update" }).element();
			dispatch(updateButton, "click");

			expect(page.getByTestId("title").element()).toHaveTextContent("updated");
		});

		it("increments updateKey when updating a toast", async () => {
			let id: string | null = null;

			await render(ToastManagerApp, {
				viewport: false,
				fields: true,
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							id = add({ id: "save", title: "Draft saved", timeout: 0 });
						},
					},
					{
						label: "update",
						onclick: ({ update }: Manager) => {
							if (id) {
								update(id, { title: "Draft synced" });
							}
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("update-key").element()).toHaveTextContent("0");

			dispatch(page.getByRole("button", { name: "update" }), "click");
			expect(page.getByTestId("update-key").element()).toHaveTextContent("1");
		});

		it("auto-dismisses when timeout changes from 0 to a positive value", async () => {
			let id: string | null = null;

			await render(ToastManagerApp, {
				list: "title",
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							id = add({ title: "test", timeout: 0 });
						},
					},
					{
						label: "update",
						onclick: ({ update }: Manager) => {
							if (id) {
								update(id, { timeout: 1000 });
							}
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("root").query()).not.toBe(null);

			dispatch(page.getByRole("button", { name: "update" }), "click");
			await rest(1000);

			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("schedules a timer when updating a loading toast to a non-loading type", async () => {
			let id: string | null = null;

			await render(ToastManagerApp, {
				list: "title",
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							id = add({ title: "loading", type: "loading" });
						},
					},
					{
						label: "update",
						onclick: ({ update }: Manager) => {
							if (id) {
								update(id, { title: "success", type: "success", timeout: 1000 });
							}
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title").element()).toHaveTextContent("loading");

			dispatch(page.getByRole("button", { name: "update" }), "click");
			expect(page.getByTestId("title").element()).toHaveTextContent("success");

			await rest(1000);
			expect(page.getByTestId("root").query()).toBe(null);
		});
	});

	describe("close", () => {
		useFakeTime();

		it("closes a toast", async () => {
			let id: string | null = null;

			await render(ToastManagerApp, {
				list: "title",
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							id = add({ title: "test" });
						},
					},
					{
						label: "close",
						onclick: ({ close }: Manager) => {
							if (id) {
								close(id);
							}
						},
					},
				],
			});

			const addButton = page.getByRole("button", { name: "add" }).element();
			dispatch(addButton, "click");

			expect(page.getByTestId("root").element()).not.toBe(null);

			const closeButton = page.getByRole("button", { name: "close" }).element();
			dispatch(closeButton, "click");

			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("closes all toasts", async () => {
			await render(ToastManagerApp, {
				list: "title",
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							add({ title: "test" });
						},
					},
					{
						label: "close",
						onclick: ({ close }: Manager) => {
							close();
						},
					},
				],
			});

			const addButton = page.getByRole("button", { name: "add" }).element();
			Array.from({ length: 5 }).forEach(() => {
				dispatch(addButton, "click");
			});

			expect(page.getByTestId("root").elements()).toHaveLength(5);

			const closeButton = page.getByRole("button", { name: "close" }).element();
			dispatch(closeButton, "click");

			expect(page.getByTestId("root").query()).toBe(null);
		});
	});

	describe("prop: timeout", () => {
		useFakeTime();

		it("applies a changed timeout to toasts added afterwards", async () => {
			const view = await render(ToastManagerApp, {
				timeout: 5000,
				buttons: [{ label: "add", onclick: ({ add }: Manager) => add({ title: "test" }) }],
			});

			await view.rerender({ timeout: 1000 });

			dispatch(page.getByRole("button", { name: "add" }), "click");

			await rest(999);
			expect(page.getByTestId("root").query()).not.toBe(null);

			await rest(2);
			expect(page.getByTestId("root").query()).toBe(null);
		});
	});

	describe("prop: limit", () => {
		useFakeTime();

		/** `TestList`: its roots, and an add button counting the toasts it added. */
		function testList() {
			let count = 0;
			return {
				list: "limit" as const,
				buttonsInViewport: true,
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							const nextCount = count + 1;
							count = nextCount;
							add({ title: `toast-${nextCount}` });
						},
					},
				],
			};
		}

		it("marks toasts as limited when the limit is exceeded", async () => {
			await render(ToastManagerApp, { limit: 2, ...testList() });

			const addButton = page.getByRole("button", { name: "add" }).element();

			dispatch(addButton, "click");
			const toast1 = page.getByTestId("toast-1").element();
			expect(toast1).not.toHaveAttribute("data-limited");

			dispatch(addButton, "click");
			const toast2 = page.getByTestId("toast-2").element();
			expect(toast2).not.toHaveAttribute("data-limited");

			dispatch(addButton, "click");
			const toast3 = page.getByTestId("toast-3").element();
			expect(toast3).not.toHaveAttribute("data-limited");
			expect(toast1).toHaveAttribute("data-limited");
		});

		it("unmarks toasts as limited when the limit is not exceeded", async () => {
			await render(ToastManagerApp, { limit: 2, ...testList() });

			const addButton = page.getByRole("button", { name: "add" }).element();

			dispatch(addButton, "click");
			const toast1 = page.getByTestId("toast-1").element();
			expect(toast1).not.toHaveAttribute("data-limited");

			dispatch(addButton, "click");
			const toast2 = page.getByTestId("toast-2").element();
			expect(toast2).not.toHaveAttribute("data-limited");

			dispatch(addButton, "click");
			const toast3 = page.getByTestId("toast-3").element();
			expect(toast3).not.toHaveAttribute("data-limited");

			const closeToast3 = page.getByTestId("close-toast-3").element();
			dispatch(closeToast3, "click");

			expect(toast1).not.toHaveAttribute("data-limited");
		});

		it("preserves limited state when upserting a limited toast", async () => {
			await render(ToastManagerApp, {
				limit: 1,
				list: "limit-title",
				buttonsInViewport: true,
				buttons: [
					{
						label: "add save",
						onclick: ({ add }: Manager) => {
							add({ id: "save", title: "Saving…", timeout: 0 });
						},
					},
					{
						label: "add other",
						onclick: ({ add }: Manager) => {
							add({ id: "other", title: "Other toast", timeout: 0 });
						},
					},
					{
						label: "upsert save",
						onclick: ({ add }: Manager) => {
							add({ id: "save", title: "Saved", timeout: 0 });
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add save" }), "click");
			const savingToast = page.getByTestId("Saving…").element();
			expect(savingToast).not.toHaveAttribute("data-limited");

			dispatch(page.getByRole("button", { name: "add other" }), "click");
			expect(savingToast).toHaveAttribute("data-limited");
			expect(page.getByTestId("Other toast").element()).not.toHaveAttribute("data-limited");

			dispatch(page.getByRole("button", { name: "upsert save" }), "click");
			const savedToast = page.getByTestId("Saved").element();
			expect(savedToast).toHaveAttribute("data-limited");
			expect(page.getByTestId("Other toast").element()).not.toHaveAttribute("data-limited");
		});

		it("recomputes limited toasts when the limit prop changes", async () => {
			const view = await render(ToastManagerApp, { limit: 1, ...testList() });

			const addButton = page.getByRole("button", { name: "add" }).element();
			dispatch(addButton, "click");
			dispatch(addButton, "click");

			const toast1 = page.getByTestId("toast-1").element();
			const toast2 = page.getByTestId("toast-2").element();

			expect(toast2).not.toHaveAttribute("data-limited");
			expect(toast1).toHaveAttribute("data-limited");

			// Raising the limit un-limits the older toast.
			await view.rerender({ limit: 2 });
			expect(toast1).not.toHaveAttribute("data-limited");

			// Lowering it again re-limits it.
			await view.rerender({ limit: 1 });
			expect(toast1).toHaveAttribute("data-limited");
		});
	});
});
