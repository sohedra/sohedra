// createToastManager: a manager made outside the tree and handed to the Provider adds, updates and
// closes toasts, and wraps a promise. Time is fake; clicks are dispatched.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Toast, type ToastObject } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { useFakeTime } from "../../kit/kit-time.js";
import ToastManagerApp from "./fixtures/toast-manager-app.svelte";

async function tickAsync(ms: number) {
	await vi.advanceTimersByTimeAsync(ms);
	flushSync();
	await settle();
}

/** The tests' buttons, each a label and a click handler. */
function buttons(entries: Record<string, () => void>) {
	return Object.entries(entries).map(([label, onclick]) => ({ label, onclick }));
}

describe("createToastManager", () => {
	useFakeTime();

	describe("add", () => {
		it("adds a toast", async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				toastManager.add({
					title: "title",
				});
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add }) });

			expect(page.getByTestId("title").query()).toBe(null);

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("title").query()).not.toBe(null);

			await tickAsync(5000);

			expect(page.getByTestId("title").query()).toBe(null);
		});

		it("returns a toast id", async () => {
			const toastManager = Toast.createToastManager();

			const toastId = toastManager.add({
				title: "title",
			});

			expect(toastId).toBeTypeOf("string");
		});

		it("upserts a toast when adding with an existing id", async () => {
			const toastManager = Toast.createToastManager();
			let firstToastId = "";
			let secondToastId = "";

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({
					add: () => {
						firstToastId = toastManager.add({
							id: "save",
							title: "Saving…",
							timeout: 1000,
						});
					},
					upsert: () => {
						secondToastId = toastManager.add({
							id: "save",
							title: "Saved",
							timeout: 1000,
						});
					},
				}),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");

			expect(page.getByTestId("title").element()).toHaveTextContent("Saving…");
			expect(page.getByTestId("root").elements()).toHaveLength(1);

			await tickAsync(900);

			dispatch(page.getByRole("button", { name: "upsert" }), "click");

			expect(firstToastId).toBe("save");
			expect(secondToastId).toBe(firstToastId);
			expect(page.getByTestId("title").element()).toHaveTextContent("Saved");
			expect(page.getByTestId("root").elements()).toHaveLength(1);

			await tickAsync(200);
			expect(page.getByTestId("title").query()).not.toBe(null);

			await tickAsync(800);
			expect(page.getByTestId("title").query()).toBe(null);
		});
	});

	describe("promise", () => {
		it("adds a toast with the loading state that is updated with the success state", async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				void toastManager.promise(
					new Promise((resolve) => {
						setTimeout(() => {
							resolve("success");
						}, 1000);
					}),
					{
						loading: "loading",
						success: "success",
						error: "error",
					},
				);
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add }) });

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");
			await settle();

			expect(page.getByTestId("description").query()).toHaveTextContent("loading");

			await tickAsync(1000);

			expect(page.getByTestId("description").query()).toHaveTextContent("success");
		});

		it("does not inherit a loading timeout when success does not specify one", async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				void toastManager.promise(
					new Promise((resolve) => {
						setTimeout(() => {
							resolve("success");
						}, 1000);
					}),
					{
						loading: {
							description: "loading",
							timeout: 0,
						},
						success: {
							description: "success",
						},
						error: "error",
					},
				);
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add }) });

			dispatch(page.getByRole("button", { name: "add" }), "click");
			await settle();

			expect(page.getByTestId("description").query()).toHaveTextContent("loading");

			await tickAsync(1000);

			expect(page.getByTestId("description").query()).toHaveTextContent("success");

			await tickAsync(5000);

			expect(page.getByTestId("description").query()).toBe(null);
		});

		it("adds a toast with the loading state that is updated with the error state", async () => {
			const toastManager = Toast.createToastManager();

			function promise() {
				toastManager
					.promise(
						new Promise((_res, rej) => {
							rej(new Error("error"));
						}),
						{
							loading: "loading",
							success: "success",
							error: "error",
						},
					)
					.catch(() => {
						// Swallow the error
					});
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add: promise }) });

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");
			// The rejection reaches the toast a few microtasks later: wait for its state.
			await vi.waitFor(() =>
				expect(page.getByTestId("description").element()).toHaveTextContent("error"),
			);
		});

		it("does not reopen a dismissed promise toast when it resolves", async () => {
			const toastManager = Toast.createToastManager();
			let resolvePromise: (value: string) => void = () => {
				throw new Error("Promise resolver should be assigned before resolving.");
			};

			function add() {
				const pendingPromise = new Promise<string>((resolve) => {
					resolvePromise = resolve;
				});

				void toastManager.promise(pendingPromise, {
					loading: "loading",
					success: "success",
					error: "error",
				});
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add }) });

			dispatch(page.getByRole("button", { name: "add" }), "click");

			expect(page.getByTestId("description").element()).toHaveTextContent("loading");

			dispatch(page.getByLabelText("close-press", { exact: true }), "click");
			resolvePromise("success");

			await settle();

			expect(page.getByTestId("title").query()).toBe(null);
		});
	});

	describe("update", () => {
		it("updates a toast", async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: "title",
				});
			}

			function update() {
				toastManager.update(toastId, {
					title: "updated",
				});
			}

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({ add, "update method": update }),
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			const updateButton = page.getByRole("button", { name: "update method" }).element();
			dispatch(updateButton, "click");

			expect(page.getByTestId("title").element()).toHaveTextContent("updated");
		});

		it("derives the update from the current toast when given a function", async () => {
			const toastManager = Toast.createToastManager<{ count: number }>();

			let toastId: string;
			const updater = vi.fn((prevToast: ToastObject<{ count: number }>) => ({
				title: `${String(prevToast.title)} updated`,
				data: { count: prevToast.data!.count + 1 },
			}));

			function add() {
				toastId = toastManager.add({ title: "title", data: { count: 1 } });
			}

			function update() {
				toastManager.update(toastId, updater);
			}

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({ add, "update method": update }),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			dispatch(page.getByRole("button", { name: "update method" }), "click");

			expect(updater).toHaveBeenCalledTimes(1);
			expect(updater.mock.calls[0]![0].data).toEqual({ count: 1 });
			expect(page.getByTestId("title").element()).toHaveTextContent("title updated");
		});

		it("resets the auto-dismiss timer when updating with the same timeout value", async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: "title",
					timeout: 1000,
				});
			}

			function resetTimeout() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({ add, "reset timeout": resetTimeout }),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title").query()).not.toBe(null);

			await tickAsync(900);
			expect(page.getByTestId("title").query()).not.toBe(null);

			dispatch(page.getByRole("button", { name: "reset timeout" }), "click");

			await tickAsync(200);
			expect(page.getByTestId("title").query()).not.toBe(null);

			await tickAsync(800);
			expect(page.getByTestId("title").query()).toBe(null);
		});

		it("resets the auto-dismiss timer when updating from 0 to a timeout, then updating with the same timeout again", async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: "title",
					timeout: 0,
				});
			}

			function setTimeoutTo1000() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			function resetTimeoutTo1000() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({
					add,
					"set timeout": setTimeoutTo1000,
					"reset timeout": resetTimeoutTo1000,
				}),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title").query()).not.toBe(null);

			dispatch(page.getByRole("button", { name: "set timeout" }), "click");

			await tickAsync(900);
			expect(page.getByTestId("title").query()).not.toBe(null);

			dispatch(page.getByRole("button", { name: "reset timeout" }), "click");

			await tickAsync(200);
			expect(page.getByTestId("title").query()).not.toBe(null);

			await tickAsync(800);
			expect(page.getByTestId("title").query()).toBe(null);
		});

		it("auto-dismisses when updating timeout from 0 to a positive value", async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: "title",
					timeout: 0,
				});
			}

			function update() {
				toastManager.update(toastId, {
					timeout: 1000,
				});
			}

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({ add, "update method": update }),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title").query()).not.toBe(null);

			dispatch(page.getByRole("button", { name: "update method" }), "click");
			await tickAsync(1000);

			expect(page.getByTestId("title").query()).toBe(null);
		});

		it("schedules a timer when updating a loading toast to a non-loading type", async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: "loading",
					type: "loading",
				});
			}

			function update() {
				toastManager.update(toastId, {
					title: "success",
					type: "success",
					timeout: 1000,
				});
			}

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({ add, "update method": update }),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title").element()).toHaveTextContent("loading");

			dispatch(page.getByRole("button", { name: "update method" }), "click");
			expect(page.getByTestId("title").element()).toHaveTextContent("success");

			await tickAsync(1000);

			expect(page.getByTestId("title").query()).toBe(null);
		});

		it("does not clear the auto-dismiss timer when updated twice before a re-render", async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: "loading",
					type: "loading",
				});
			}

			function doubleUpdate() {
				toastManager.update(toastId, {
					type: "success",
					timeout: 1000,
				});

				toastManager.update(toastId, {
					title: "new",
				});
			}

			await render(ToastManagerApp, {
				toastManager,
				buttons: buttons({ add, "double update": doubleUpdate }),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");
			expect(page.getByTestId("title").element()).toHaveTextContent("loading");

			dispatch(page.getByRole("button", { name: "double update" }), "click");
			expect(page.getByTestId("title").element()).toHaveTextContent("new");

			await tickAsync(1000);

			expect(page.getByTestId("title").query()).toBe(null);
		});
	});

	describe("close", () => {
		it("closes a toast", async () => {
			const toastManager = Toast.createToastManager();

			let toastId: string;

			function add() {
				toastId = toastManager.add({
					title: "title",
				});
			}

			function close() {
				toastManager.close(toastId);
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add, close }) });

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			const closeButton = page.getByRole("button", { name: "close" }).element();
			dispatch(closeButton, "click");

			expect(page.getByTestId("title").query()).toBe(null);
		});

		it("closes all toasts", async () => {
			const toastManager = Toast.createToastManager();

			function add() {
				toastManager.add({ title: "title" });
			}

			function close() {
				toastManager.close();
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add, close }) });

			const button = page.getByRole("button", { name: "add" }).element();
			Array.from({ length: 5 }).forEach(() => {
				dispatch(button, "click");
			});

			const closeButton = page.getByRole("button", { name: "close" }).element();
			dispatch(closeButton, "click");

			expect(page.getByTestId("title").query()).toBe(null);
		});

		it("does not call onClose when closing toasts that are already ending", async () => {
			const toastManager = Toast.createToastManager();
			const onCloseSpy1 = vi.fn(() => {
				toastManager.close();
			});
			const onCloseSpy2 = vi.fn();
			let toastId1: string;

			function add() {
				toastId1 = toastManager.add({
					title: "toast 1",
					onClose: onCloseSpy1,
				});

				toastManager.add({
					title: "toast 2",
					onClose: onCloseSpy2,
				});
			}

			function close() {
				toastManager.close(toastId1);
			}

			await render(ToastManagerApp, { toastManager, buttons: buttons({ add, close }) });

			dispatch(page.getByRole("button", { name: "add" }), "click");
			dispatch(page.getByRole("button", { name: "close" }), "click");

			expect(onCloseSpy1.mock.calls.length).toBe(1);
			expect(onCloseSpy2.mock.calls.length).toBe(1);
		});
	});
});
