// useToastManager's promise: the loading, success and error toasts, their timeouts, and a
// toast dismissed while loading. Time is fake; clicks are dispatched.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { UseToastManagerReturnValue } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastManagerApp from "./fixtures/toast-manager-app.svelte";

type Manager = UseToastManagerReturnValue;

/** A pointer coming in from outside the page onto `element`, entering each of its ancestors. */
function mouseEnter(element: Element) {
	dispatch(element, "mouseover");
	const entered: Element[] = [];
	for (let node: Element | null = element; node; node = node.parentElement) {
		entered.unshift(node);
	}
	entered.forEach((node) => dispatch(node, "mouseenter"));
}

/** A pointer leaving the page from `element`, leaving each of its ancestors. */
function mouseLeave(element: Element) {
	dispatch(element, "mouseout");
	for (let node: Element | null = element; node; node = node.parentElement) {
		dispatch(node, "mouseleave");
	}
}

describe("useToast", () => {
	describe("promise", () => {
		useFakeTime();

		/** `AddButton`: a button calling `promise` with what `run` returns. */
		function promiseButton(run: (promise: Manager["promise"]) => unknown) {
			return [{ label: "add", onclick: ({ promise }: Manager) => void run(promise) }];
		}

		it("displays success state as description after promise resolves", async () => {
			await render(ToastManagerApp, {
				list: "promise",
				buttons: promiseButton((promise) =>
					promise(
						new Promise((res) => {
							setTimeout(() => {
								res("success");
							}, 1000);
						}),
						{ loading: "loading", success: "success", error: "error" },
					),
				),
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("description").element()).toHaveTextContent("loading");

			await rest(1000);

			expect(page.getByTestId("description").element()).toHaveTextContent("success");
		});

		it("displays error state as description after promise rejects", async () => {
			await render(ToastManagerApp, {
				list: "promise",
				buttons: promiseButton((promise) =>
					promise(
						new Promise((res, rej) => {
							setTimeout(() => {
								rej(new Error("error"));
							}, 1000);
						}),
						{ loading: "loading", success: "success", error: "error" },
					).catch(() => {
						// Explicitly catch rejection to prevent test failure
					}),
				),
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("description").element()).toHaveTextContent("loading");

			await rest(1000);

			expect(page.getByTestId("description").element()).toHaveTextContent("error");
		});

		it("passes data when success is a function", async () => {
			await render(ToastManagerApp, {
				list: "promise",
				buttons: promiseButton((promise) =>
					promise(
						new Promise((res) => {
							res("test success");
						}),
						{ loading: "loading", success: (data) => String(data), error: "error" },
					),
				),
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("description").element()).toHaveTextContent("loading");

			await rest(1000);

			expect(page.getByTestId("description").element()).toHaveTextContent("test success");
		});

		it("accepts a function that returns full options for the success state", async () => {
			await render(ToastManagerApp, {
				list: "promise",
				buttons: promiseButton((promise) =>
					promise(
						new Promise<string>((res) => {
							res("everything");
						}),
						{
							loading: "loading",
							success: (data) => ({ title: `saved ${data}`, description: "done", timeout: 2000 }),
							error: "error",
						},
					),
				),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");

			await rest(1000);

			expect(page.getByTestId("title").element()).toHaveTextContent("saved everything");
			expect(page.getByTestId("description").element()).toHaveTextContent("done");

			// The `timeout` from the resolved options object is honored too.
			await rest(1999);
			expect(page.getByTestId("root").query()).not.toBe(null);

			await rest(2);
			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("passes data when error is a function", async () => {
			await render(ToastManagerApp, {
				list: "promise",
				buttons: promiseButton((promise) =>
					promise(
						new Promise((res, rej) => {
							rej(new Error("test error"));
						}),
						{
							loading: "loading",
							success: "success",
							error: (error: Error) => `${error.message}`,
						},
					).catch(() => {
						// Explicitly catch rejection to prevent test failure
					}),
				),
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("description").element()).toHaveTextContent("loading");

			await rest(1000);

			expect(page.getByTestId("description").element()).toHaveTextContent("test error");
		});

		it("supports custom options", async () => {
			await render(ToastManagerApp, {
				list: "promise",
				buttons: promiseButton((promise) =>
					promise(
						new Promise((res) => {
							res("success");
						}),
						{
							loading: { title: "loading title", description: "loading description" },
							success: "success",
							error: "error",
						},
					),
				),
			});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			expect(page.getByTestId("title").element()).toHaveTextContent("loading title");
			expect(page.getByTestId("description").element()).toHaveTextContent("loading description");

			await settle();
		});

		it("does not reopen a dismissed promise toast when it resolves", async () => {
			let resolvePromise: (value: string) => void = () => {
				throw new Error("Promise resolver should be assigned before resolving.");
			};

			await render(ToastManagerApp, {
				list: "promise",
				buttons: promiseButton((promise) => {
					const pendingPromise = new Promise<string>((resolve) => {
						resolvePromise = resolve;
					});

					return promise(pendingPromise, {
						loading: "loading",
						success: "success",
						error: "error",
					});
				}),
			});

			dispatch(page.getByRole("button", { name: "add" }), "click");

			expect(page.getByTestId("description").element()).toHaveTextContent("loading");

			dispatch(page.getByLabelText("close-press", { exact: true }), "click");
			resolvePromise("success");

			await settle();

			expect(page.getByTestId("root").query()).toBe(null);
		});

		describe("timeout handling", () => {
			/** A promise settling after 1000ms, as most of these cases add. */
			function settleAfter1000(outcome: "resolve" | "reject") {
				return new Promise((res, rej) => {
					setTimeout(() => {
						if (outcome === "resolve") {
							res("success");
						} else {
							rej(new Error("error"));
						}
					}, 1000);
				});
			}

			it("auto-dismisses success toast after default timeout when promise resolves", async () => {
				await render(ToastManagerApp, {
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("resolve"), {
							loading: "loading",
							success: "success",
							error: "error",
						}),
					),
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				expect(page.getByTestId("description").element()).toHaveTextContent("loading");

				await rest(1000);

				expect(page.getByTestId("description").element()).toHaveTextContent("success");

				await rest(5000);

				expect(page.getByTestId("root").query()).toBe(null);
			});

			it("auto-dismisses error toast after default timeout when promise rejects", async () => {
				await render(ToastManagerApp, {
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("reject"), {
							loading: "loading",
							success: "success",
							error: "error",
						}).catch(() => {
							// Explicitly catch rejection to prevent test failure
						}),
					),
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				expect(page.getByTestId("description").element()).toHaveTextContent("loading");

				await rest(1000);

				expect(page.getByTestId("description").element()).toHaveTextContent("error");

				await rest(5000);
				expect(page.getByTestId("root").query()).toBe(null);
			});

			it("uses custom timeout from success options when promise resolves", async () => {
				await render(ToastManagerApp, {
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("resolve"), {
							loading: "loading",
							success: { description: "success", timeout: 2000 },
							error: "error",
						}),
					),
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				await rest(1000);

				expect(page.getByTestId("description").element()).toHaveTextContent("success");

				await rest(1000);
				expect(page.getByTestId("root").element()).not.toBe(null);

				await rest(1000);
				expect(page.getByTestId("root").query()).toBe(null);
			});

			it("uses custom timeout from error options when promise rejects", async () => {
				await render(ToastManagerApp, {
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("reject"), {
							loading: "loading",
							success: "success",
							error: { description: "error", timeout: 3000 },
						}).catch(() => {
							// Explicitly catch rejection to prevent test failure
						}),
					),
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				await rest(1000);

				expect(page.getByTestId("description").element()).toHaveTextContent("error");

				await rest(2000);
				expect(page.getByTestId("root").element()).not.toBe(null);

				await rest(1000);
				expect(page.getByTestId("root").query()).toBe(null);
			});

			it("uses provider timeout when no custom timeout is specified", async () => {
				await render(ToastManagerApp, {
					timeout: 1000,
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("resolve"), {
							loading: "loading",
							success: "success",
							error: "error",
						}),
					),
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				await rest(1000);

				expect(page.getByTestId("description").element()).toHaveTextContent("success");

				await rest(1000);
				expect(page.getByTestId("root").query()).toBe(null);
			});

			it("does not inherit a loading timeout when success does not specify one", async () => {
				await render(ToastManagerApp, {
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("resolve"), {
							loading: { description: "loading", timeout: 0 },
							success: "success",
							error: "error",
						}),
					),
				});

				dispatch(page.getByRole("button", { name: "add" }), "click");
				expect(page.getByTestId("description").element()).toHaveTextContent("loading");

				await rest(1000);
				expect(page.getByTestId("description").element()).toHaveTextContent("success");

				await rest(5000);
				expect(page.getByTestId("root").query()).toBe(null);
			});

			it("does not auto-dismiss when timeout is set to 0", async () => {
				await render(ToastManagerApp, {
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("resolve"), {
							loading: "loading",
							success: { description: "success", timeout: 0 },
							error: "error",
						}),
					),
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				await rest(1000);

				expect(page.getByTestId("description").element()).toHaveTextContent("success");

				await rest(10000);
				expect(page.getByTestId("root").element()).not.toBe(null);
			});

			it("pauses timers when hovering over toast", async () => {
				await render(ToastManagerApp, {
					list: "promise",
					buttons: promiseButton((promise) =>
						promise(settleAfter1000("resolve"), {
							loading: "loading",
							success: { description: "success", timeout: 3000 },
							error: "error",
						}),
					),
				});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");

				await rest(1000);

				expect(page.getByTestId("description").element()).toHaveTextContent("success");

				await rest(1000);

				const toast = page.getByTestId("root").element();
				mouseEnter(toast);

				await rest(5000);
				expect(page.getByTestId("root").element()).not.toBe(null);

				mouseLeave(toast);
				await rest(2000);
				expect(page.getByTestId("root").query()).toBe(null);
			});
		});
	});
});
