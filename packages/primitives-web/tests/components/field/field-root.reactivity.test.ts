// Field.Root over time and teardown: async results that outlive the control or the field, a
// rejected validator, equal props given again, and a control replaced mid-validation or during an
// outro.

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextTask } from "../../kit/kit-frames.js";
import FieldControlSwap from "./fixtures/field-control-swap.svelte";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldInForm from "./fixtures/field-in-form.svelte";
import FieldReprovided from "./fixtures/field-reprovided.svelte";

/** A validator whose one pending result the test resolves. */
function pendingValidator() {
	let resolveValidate: ((value: string | null) => void) | undefined;
	const validate = vi.fn(
		() =>
			new Promise<string | null>((resolve) => {
				resolveValidate = resolve;
			}),
	);
	return { validate, resolve: (value: string | null) => resolveValidate?.(value) };
}

describe("Field.Root", () => {
	describe("when an async validation outlives its control or field", () => {
		it("drops the result once the control unmounts", async () => {
			const { validate, resolve } = pendingValidator();
			const screen = await render(FieldDemo, { root: { validationMode: "onChange", validate } });

			await userEvent.fill(screen.getByRole("textbox"), "abc");
			await expect.poll(() => validate).toHaveBeenCalledTimes(1);

			await screen.rerender({ mounted: false });

			resolve("error");
			await nextTask();

			expect(screen.getByTestId("error").query()).toBe(null);
			await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-invalid");
		});

		// The whole field unmounts while its validator runs.
		it("doesn't throw once the field unmounts", async () => {
			const { validate, resolve } = pendingValidator();
			const errors: unknown[] = [];
			const onError = (event: ErrorEvent) => errors.push(event.error);
			const onRejection = (event: PromiseRejectionEvent) => errors.push(event.reason);
			window.addEventListener("error", onError);
			window.addEventListener("unhandledrejection", onRejection);
			onTestFinished(() => {
				window.removeEventListener("error", onError);
				window.removeEventListener("unhandledrejection", onRejection);
			});
			const screen = await render(FieldDemo, { root: { validationMode: "onChange", validate } });

			await userEvent.fill(screen.getByRole("textbox"), "abc");
			await screen.unmount();

			resolve("error");
			await nextTask();

			expect(errors).toEqual([]);
		});

		it("keeps the error it showed when the validator rejects", async () => {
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
			const screen = await render(FieldInForm, {
				root: { name: "username", validationMode: "onBlur", validate },
				onCommit: (readCommit: (value: unknown) => Promise<void>) => {
					commit = readCommit;
				},
				onSubmit,
			});
			const control = screen.getByRole("textbox");
			const error = screen.getByTestId("error");

			await userEvent.click(control);
			await userEvent.fill(control, "taken");
			await userEvent.tab();

			await expect.element(error).toHaveTextContent("Username is taken");

			// No input reaches the validator's rejection while the field holds an error: the case
			// commits through the field's context.
			await expect(commit?.("taken")).rejects.toThrow("network");

			await expect.element(error).toHaveTextContent("Username is taken");
			await expect.element(control).toHaveAttribute("aria-invalid", "true");

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));
			await nextTask();

			expect(onSubmit).not.toHaveBeenCalled();
		});
	});

	describe("when equal props are given again", () => {
		it("doesn't attach the control again or move focus", async () => {
			const counts: Record<string, number> = {};
			const screen = await render(FieldReprovided, { counts });
			const control = screen.getByRole("textbox");
			expect(counts.registerControl).toBe(1);

			await userEvent.click(control);
			expect(counts).toMatchObject({ registerControl: 1, focus: 1 });
			const blurs = counts.blur ?? 0;

			// A real click on the button would move focus to it and back: the re-render alone is the
			// case, so the clicks are dispatched and the control keeps focus.
			const rerender = screen.getByRole("button", { name: "rerender" });
			dispatch(rerender, "click");
			dispatch(rerender, "click");
			(control.element() as HTMLInputElement).focus();
			await expect.element(control).toHaveFocus();

			expect(counts).toMatchObject({ registerControl: 1, focus: 1 });
			expect(counts.blur ?? 0).toBe(blurs);
			await expect.element(screen.getByTestId("root")).toHaveAttribute("data-focused");
		});
	});

	describe("when the control is swapped", () => {
		it.each([
			["{#if}", "if", false],
			["{#key}", "key", false],
			["{#if} with an outro on the old branch", "if", true],
			["{#key} with an outro on the old branch", "key", true],
		] as const)("leaves the field on the new control after a %s swap", async (_, mode, outro) => {
			const validate = vi.fn((value: unknown) => (value === "bad" ? "error" : null));
			const screen = await render(FieldControlSwap, { mode, outro, validate });
			const root = screen.getByTestId("root");

			await userEvent.click(screen.getByRole("button", { name: "swap" }));
			// The outgoing branch tears down, after its transition when it has an outro.
			await expect.poll(() => screen.getByTestId("control-a").query()).toBe(null);

			const next = screen.getByTestId("control-b");
			await userEvent.fill(next, "bad");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("error");
			expect(validate).toHaveBeenLastCalledWith("bad", {});

			await userEvent.fill(next, "fine");
			screen.component.validateField();
			await expect.element(root).toHaveAttribute("data-valid");
			expect(validate).toHaveBeenLastCalledWith("fine", {});
			await expect.element(root).toHaveAttribute("data-filled");
		});

		it.each(["if", "key"] as const)(
			"validates the new control while the outgoing one is still mounted ({#%s})",
			async (mode) => {
				// The outgoing control is natively invalid (pattern mismatch); the new one is valid.
				const screen = await render(FieldControlSwap, { mode, outro: true, firstPattern: "x" });

				// The outro lasts 60 ms, which a real click's round trip can outlast: the click is
				// dispatched so the case runs inside the outro.
				dispatch(screen.getByRole("button", { name: "swap" }), "click");
				// Still in the outro window: both controls are in the DOM.
				expect(screen.getByTestId("control-a").query()).not.toBe(null);

				screen.component.validateField();

				await expect.element(screen.getByTestId("root")).toHaveAttribute("data-valid");
				expect(screen.getByTestId("error").query()).toBe(null);
			},
		);
	});
});
