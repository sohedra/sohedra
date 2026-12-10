// useToastManager's add: the options a toast takes, its default and own timeout, onClose and
// onRemove, and priority. Time is fake; clicks and hovers are dispatched.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { UseToastManagerReturnValue } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastManagerApp from "./fixtures/toast-manager-app.svelte";
import ToastManagerIsolated from "./fixtures/toast-manager-isolated.svelte";

type Manager = UseToastManagerReturnValue;

describe("useToast", () => {
	describe("add", () => {
		useFakeTime();

		it("adds a toast to the viewport that auto-dismisses after 5s by default", async () => {
			await render(ToastManagerApp, {
				buttons: [{ label: "add", onclick: ({ add }: Manager) => add({ title: "test" }) }],
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("root").query()).not.toBe(null);

			await rest(5000);

			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("keeps multiple providers isolated when one provider updates", async () => {
			await render(ToastManagerIsolated, {});

			dispatch(page.getByRole("button", { name: "add first" }), "click");
			dispatch(page.getByRole("button", { name: "add second" }), "click");

			expect(page.getByText("First toast", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("Second toast", { exact: true }).element()).not.toBe(null);

			dispatch(page.getByRole("button", { name: "update first" }), "click");

			expect(page.getByText("First toast updated", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("Second toast updated", { exact: true }).query()).toBe(null);
			expect(page.getByText("Second toast", { exact: true }).element()).not.toBe(null);
		});

		it("replaces a closing toast when adding again with the same id", async () => {
			let toastId: string | null = null;

			await render(ToastManagerApp, {
				count: true,
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							toastId = add({ id: "save", title: "Saving…", timeout: 0 });
						},
					},
					{
						label: "close",
						onclick: ({ close }: Manager) => {
							if (toastId) {
								close(toastId);
							}
						},
					},
					{
						label: "re-add",
						onclick: ({ add }: Manager) => {
							toastId = add({ id: "save", title: "Saved", timeout: 0 });
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title").element()).toHaveTextContent("Saving…");
			expect(page.getByTestId("root").elements()).toHaveLength(1);

			dispatch(page.getByRole("button", { name: "close" }), "click");
			dispatch(page.getByRole("button", { name: "re-add" }), "click");

			expect(page.getByTestId("title").element()).toHaveTextContent("Saved");
			expect(page.getByTestId("root").elements()).toHaveLength(1);
			expect(page.getByTestId("toast-count").element()).toHaveTextContent("1");
		});

		it("does not call onRemove when replacing an ending toast", async () => {
			const onRemoveSpy = vi.fn();
			let toastId: string | null = null;

			await render(ToastManagerApp, {
				viewport: false,
				count: true,
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							toastId = add({ id: "save", title: "Saving…", timeout: 0, onRemove: onRemoveSpy });
						},
					},
					{
						label: "close",
						onclick: ({ close }: Manager) => {
							if (toastId) {
								close(toastId);
							}
						},
					},
					{
						label: "re-add",
						onclick: ({ add }: Manager) => {
							toastId = add({ id: "save", title: "Saved", timeout: 0 });
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("toast-count").element()).toHaveTextContent("1");

			dispatch(page.getByRole("button", { name: "close" }), "click");
			dispatch(page.getByRole("button", { name: "re-add" }), "click");

			expect(page.getByTestId("toast-count").element()).toHaveTextContent("1");
			expect(onRemoveSpy).toHaveBeenCalledTimes(0);
		});

		it("calls onRemove once after replacing an ending toast and later removing the replacement", async () => {
			const onRemoveSpy = vi.fn();
			let toastId: string | null = null;

			await render(ToastManagerApp, {
				viewport: "toggle",
				count: true,
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							toastId = add({ id: "save", title: "Saving…", timeout: 0, onRemove: onRemoveSpy });
						},
					},
					{
						label: "close",
						onclick: ({ close }: Manager) => {
							if (toastId) {
								close(toastId);
							}
						},
					},
					{
						label: "re-add",
						onclick: ({ add }: Manager) => {
							toastId = add({ id: "save", title: "Saved", timeout: 0, onRemove: onRemoveSpy });
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			dispatch(page.getByRole("button", { name: "close" }), "click");
			dispatch(page.getByRole("button", { name: "re-add" }), "click");

			expect(page.getByTestId("toast-count").element()).toHaveTextContent("1");
			expect(onRemoveSpy).toHaveBeenCalledTimes(0);

			dispatch(page.getByRole("button", { name: "show viewport" }), "click");
			dispatch(page.getByRole("button", { name: "close" }), "click");

			expect(onRemoveSpy).toHaveBeenCalledTimes(1);
		});

		it("ignores transitionStatus when upserting an existing toast", async () => {
			await render(ToastManagerApp, {
				viewport: false,
				fields: true,
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							add({ id: "save", title: "Saving…", timeout: 0 });
						},
					},
					{
						label: "upsert",
						onclick: ({ add }: Manager) => {
							add({
								id: "save",
								title: "Saved",
								timeout: 0,
								// @ts-expect-error - transitionStatus is managed internally
								transitionStatus: "ending",
							});
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title-value").element()).toHaveTextContent("Saving…");
			expect(page.getByTestId("transition-status").element()).toHaveTextContent("starting");

			dispatch(page.getByRole("button", { name: "upsert" }), "click");
			expect(page.getByTestId("title-value").element()).toHaveTextContent("Saved");
			expect(page.getByTestId("transition-status").element()).toHaveTextContent("starting");
		});

		it("increments updateKey when adding again with the same id", async () => {
			await render(ToastManagerApp, {
				viewport: false,
				fields: true,
				buttons: [
					{
						label: "add",
						onclick: ({ add }: Manager) => {
							add({ id: "save", title: "Draft saved", timeout: 0 });
						},
					},
				],
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("update-key").element()).toHaveTextContent("0");

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("update-key").element()).toHaveTextContent("1");
		});

		describe("option: timeout", () => {
			it("dismisses the toast after the specified timeout", async () => {
				await render(ToastManagerApp, {
					buttons: [
						{ label: "add", onclick: ({ add }: Manager) => add({ title: "test", timeout: 1000 }) },
					],
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				expect(page.getByTestId("root").query()).not.toBe(null);

				await rest(1000);

				expect(page.getByTestId("root").query()).toBe(null);
			});
		});

		describe("option: title", () => {
			it("renders the title", async () => {
				await render(ToastManagerApp, {
					list: "title",
					buttons: [
						{
							label: "add",
							onclick: ({ add }: Manager) => add({ title: "title", description: "description" }),
						},
					],
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				expect(page.getByTestId("title").query()).toHaveTextContent("title");
			});
		});

		describe("option: description", () => {
			it("renders the description", async () => {
				await render(ToastManagerApp, {
					list: "description",
					buttons: [
						{
							label: "add",
							onclick: ({ add }: Manager) => add({ title: "title", description: "description" }),
						},
					],
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				expect(page.getByTestId("description").query()).toHaveTextContent("description");
			});
		});

		describe("option: type", () => {
			it("renders the type", async () => {
				await render(ToastManagerApp, {
					list: "type",
					buttons: [
						{
							label: "add",
							onclick: ({ add }: Manager) => add({ title: "test", type: "success" }),
						},
					],
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				expect(page.getByTestId("title").query()).toHaveTextContent("test");
				expect(page.getByText("success", { exact: true }).query()).not.toBe(null);
			});
		});

		describe("option: onClose", () => {
			it("calls onClose when the toast is closed", async () => {
				const onCloseSpy = vi.fn();
				let id: string | null = null;

				await render(ToastManagerApp, {
					buttons: [
						{
							label: "add",
							onclick: ({ add }: Manager) => {
								id = add({ title: "test", onClose: onCloseSpy });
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

				expect(onCloseSpy.mock.calls.length).toBe(0);

				const closeButton = page.getByRole("button", { name: "close" }).element();
				dispatch(closeButton, "click");

				expect(onCloseSpy.mock.calls.length).toBe(1);
			});

			it("calls onClose when the toast auto-dismisses", async () => {
				const onCloseSpy = vi.fn();

				await render(ToastManagerApp, {
					buttons: [
						{
							label: "add",
							onclick: ({ add }: Manager) => {
								add({ title: "test", timeout: 1000, onClose: onCloseSpy });
							},
						},
					],
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				expect(onCloseSpy.mock.calls.length).toBe(0);

				await rest(1000);

				expect(onCloseSpy.mock.calls.length).toBe(1);
			});
		});

		describe("option: onRemove", () => {
			it("calls onRemove when the toast is removed", async () => {
				const onRemoveSpy = vi.fn();
				let id: string | null = null;

				await render(ToastManagerApp, {
					buttons: [
						{
							label: "add",
							onclick: ({ add }: Manager) => {
								id = add({ title: "test", onRemove: onRemoveSpy });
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

				expect(onRemoveSpy.mock.calls.length).toBe(0);

				const closeButton = page.getByRole("button", { name: "close" }).element();
				dispatch(closeButton, "click");

				expect(onRemoveSpy.mock.calls.length).toBe(1);
			});
		});

		describe("option: priority", () => {
			it("applies correct ARIA attributes for high priority toasts", async () => {
				await render(ToastManagerApp, {
					buttons: [
						{
							label: "add high",
							onclick: ({ add }: Manager) => add({ title: "high priority", priority: "high" }),
						},
					],
				});

				const highPriorityButton = page.getByRole("button", { name: "add high" }).element();
				dispatch(highPriorityButton, "click");

				const highRoot = page.getByTestId("root").element();

				expect(highRoot.getAttribute("role")).toBe("alertdialog");
				expect(highRoot.getAttribute("aria-modal")).toBe("false");
				expect(page.getByRole("alert").element()).not.toBe(null);
				expect(page.getByRole("alert").element().getAttribute("aria-atomic")).toBe("true");

				const closeHighButton = page.getByLabelText("close-press", { exact: true }).element();
				dispatch(closeHighButton, "click");

				expect(page.getByRole("alert").query()).toBe(null);
			});
		});
	});
});
