// Field.Root over time and teardown: debounced validation, async results that outlive the control
// or the field, a control replaced mid-validation, and equal props given again.
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import {
	blur,
	byTestId,
	change,
	click,
	createDeferredValidator,
	flushMicrotasks,
	focus,
} from "./field-test-utils.js";
import FieldControlAndSwitch from "./fixtures/field-control-and-switch.svelte";
import FieldControlSwap from "./fixtures/field-control-swap.svelte";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldReprovided from "./fixtures/field-reprovided.svelte";

const minLength = (value: unknown) => ((value as string).length < 3 ? "error" : null);
const button = (name: string) => page.getByRole("button", { name }).element() as HTMLElement;

describe("Field.Root", () => {
	const root = () => byTestId("root");
	const control = () => byTestId<HTMLInputElement>("control");

	describe("prop: validationDebounceTime", () => {
		beforeEach(() => {
			vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		function tick(ms: number) {
			vi.advanceTimersByTime(ms);
			flushSync();
		}

		it("should debounce validation", async () => {
			await render(FieldFixture, {
				root: { validationDebounceTime: 100, validationMode: "onChange", validate: minLength },
				errors: [{}],
			});

			expect(page.getByText("error").query()).toBe(null);

			change(control(), "t");

			expect(control()).not.toHaveAttribute("aria-invalid");

			tick(99);

			change(control(), "te");

			tick(99);

			expect(control()).not.toHaveAttribute("aria-invalid");

			tick(1);

			expect(control()).toHaveAttribute("aria-invalid", "true");
			expect(page.getByText("error").query()).not.toBe(null);
		});

		it("drops a pending debounced validation when the control unmounts", async () => {
			const validate = vi.fn(() => "error");

			const { rerender } = await render(FieldFixture, {
				root: { validationDebounceTime: 100, validationMode: "onChange", validate },
				errors: [{}],
			});

			change(control(), "abc");

			tick(99);

			await rerender({ mounted: false });
			flushSync();

			tick(100);

			expect(validate).not.toHaveBeenCalled();
			expect(page.getByTestId("error").query()).toBe(null);
			expect(root()).not.toHaveAttribute("data-invalid");
		});

		it("ignores async validation results superseded during debounce", async () => {
			const { validate: deferred, byValue } = createDeferredValidator();
			const validate = vi.fn(deferred);

			await render(FieldFixture, {
				root: { validationDebounceTime: 100, validationMode: "onChange", validate },
				errors: [{}],
			});

			change(control(), "old");
			tick(100);

			expect(validate.mock.lastCall?.[0]).toBe("old");

			change(control(), "new");

			byValue.old("old error");
			await flushMicrotasks();

			expect(page.getByText("old error").query()).toBe(null);
			expect(control()).not.toHaveAttribute("aria-invalid");

			tick(100);

			byValue.new(null);
			await flushMicrotasks();

			expect(validate.mock.lastCall?.[0]).toBe("new");
			expect(page.getByText("old error").query()).toBe(null);
			expect(control()).not.toHaveAttribute("aria-invalid");
		});

		it("drops a pending validation when another field-aware control takes ownership", async () => {
			const validate = vi.fn(() => "error");

			await render(FieldControlAndSwitch, { validate });

			change(control(), "abc");

			tick(99);

			page
				.getByText("add switch")
				.element()
				.dispatchEvent(new MouseEvent("click", { bubbles: true }));
			flushSync();

			tick(100);

			expect(validate).not.toHaveBeenCalled();
			expect(page.getByTestId("error").query()).toBe(null);
			expect(byTestId("root")).not.toHaveAttribute("data-invalid");
		});

		it("keeps a pending debounce armed across the first registration", async () => {
			const validate = vi.fn(() => "error");

			await render(FieldFixture, {
				root: { validationDebounceTime: 100, validationMode: "onChange", validate },
				errors: [{}],
			});

			change(control(), "abc");

			tick(100);

			expect(validate).toHaveBeenCalledTimes(1);
			expect(byTestId("error")).toHaveTextContent("error");
		});
	});

	describe("async validation and unmounting", () => {
		it("drops an in-flight async validation when the control unmounts", async () => {
			let resolveValidate: ((value: string | null) => void) | undefined;
			const validate = vi.fn(
				() =>
					new Promise<string | null>((resolve) => {
						resolveValidate = resolve;
					}),
			);

			const { rerender } = await render(FieldFixture, {
				root: { validationMode: "onChange", validate },
				errors: [{}],
			});

			change(control(), "abc");
			expect(validate).toHaveBeenCalledTimes(1);

			await rerender({ mounted: false });
			flushSync();

			resolveValidate?.("error");
			await flushMicrotasks();

			expect(page.getByTestId("error").query()).toBe(null);
			expect(root()).not.toHaveAttribute("data-invalid");
		});

		// The whole field unmounts while its validator runs.
		it("does not throw when the field unmounts while async validation is in flight", async () => {
			let resolveValidate: ((value: string | null) => void) | undefined;
			const validate = () =>
				new Promise<string | null>((resolve) => {
					resolveValidate = resolve;
				});
			const errors: unknown[] = [];
			const onError = (event: ErrorEvent) => errors.push(event.error);
			const onRejection = (event: PromiseRejectionEvent) => errors.push(event.reason);
			window.addEventListener("error", onError);
			window.addEventListener("unhandledrejection", onRejection);

			try {
				const { unmount } = await render(FieldFixture, {
					root: { validationMode: "onChange", validate },
					errors: [{}],
				});

				change(control(), "abc");
				void unmount();

				resolveValidate?.("error");
				await flushMicrotasks();
				await new Promise((resolve) => setTimeout(resolve, 0));

				expect(errors).toEqual([]);
			} finally {
				window.removeEventListener("error", onError);
				window.removeEventListener("unhandledrejection", onRejection);
			}
		});

		it("keeps the published error when async validation rejects", async () => {
			const onSubmit = vi.fn();
			let commit: ((value: unknown) => Promise<void>) | undefined;

			let calls = 0;
			const validate = async () => {
				calls += 1;
				if (calls === 2) {
					throw new Error("network");
				}
				return "Username is taken";
			};

			await render(FieldFixture, {
				root: { name: "username", validationMode: "onBlur", validate },
				errors: [{}],
				onCommit: (readCommit: (value: unknown) => Promise<void>) => {
					commit = readCommit;
				},
				form: { onSubmit },
			});

			focus(control());
			change(control(), "taken");
			blur(control());
			await flushMicrotasks();

			expect(byTestId("error")).toHaveTextContent("Username is taken");

			await expect(commit?.("taken")).rejects.toThrow("network");
			flushSync();

			expect(byTestId("error")).toHaveTextContent("Username is taken");
			expect(control()).toHaveAttribute("aria-invalid", "true");

			click(page.getByText("submit").element() as HTMLElement);
			await flushMicrotasks();

			expect(onSubmit).not.toHaveBeenCalled();
		});
	});
});

describe("Field (Sohedra)", () => {
	const root = () => byTestId("root");
	const control = () => byTestId<HTMLInputElement>("control");

	describe("reactivity", () => {
		it("doesn't re-attach the control or flicker focus when equal props are re-provided", async () => {
			const counts: Record<string, number> = {};
			await render(FieldReprovided, { counts });
			expect(counts.attachControl).toBe(1);

			focus(control());
			expect(counts).toMatchObject({ attachControl: 1, focus: 1 });
			const blurs = counts.blur ?? 0;

			click(button("rerender"));
			click(button("rerender"));
			control().focus();
			flushSync();

			expect(counts).toMatchObject({ attachControl: 1, focus: 1 });
			expect(counts.blur ?? 0).toBe(blurs);
			expect(root()).toHaveAttribute("data-focused");
		});
	});

	describe("control swap", () => {
		it.each([
			["{#if}", "if", false],
			["{#key}", "key", false],
			["{#if} with an outro on the old branch", "if", true],
			["{#key} with an outro on the old branch", "key", true],
		] as const)("leaves the field on the new control after a %s swap", async (_, mode, outro) => {
			const validate = vi.fn((value: unknown) => (value === "bad" ? "error" : null));
			const { component } = await render(FieldControlSwap, { mode, outro, validate });

			click(button("swap"));
			if (outro) {
				// Let the outgoing branch finish its transition and tear down.
				await new Promise((resolve) => setTimeout(resolve, 150));
				flushSync();
			}

			const next = byTestId<HTMLInputElement>("control-b");
			change(next, "bad");
			expect(validate).toHaveBeenLastCalledWith("bad", {});
			expect(byTestId("error")).toHaveTextContent("error");

			change(next, "fine");
			component.validateField();
			flushSync();
			expect(validate).toHaveBeenLastCalledWith("fine", {});
			expect(root()).toHaveAttribute("data-valid");
			expect(root()).toHaveAttribute("data-filled");
		});
	});

	describe("control swap during an outro", () => {
		it.each(["if", "key"] as const)(
			"validates the new control while the outgoing one is still mounted ({#%s})",
			async (mode) => {
				// The outgoing control is natively invalid (pattern mismatch); the new one is valid.
				const { component } = await render(FieldControlSwap, {
					mode,
					outro: true,
					firstPattern: "x",
				});

				click(button("swap"));
				// Still in the outro window: both controls are in the DOM.
				expect(page.getByTestId("control-a").query()).not.toBe(null);

				component.validateField();
				flushSync();

				expect(root()).toHaveAttribute("data-valid");
				expect(page.getByTestId("error").query()).toBe(null);
			},
		);
	});
});
