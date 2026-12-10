// What only Svelte gives CheckboxGroup: `bind:value` (writes, defaults, an array mutated in place,
// an unset binding), a bound value validated while no checkbox is mounted, and Field.Root's
// imperative validation through `bind:this`.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import CheckboxGroupDemo from "./fixtures/checkbox-group-demo.svelte";
import CheckboxGroupInField from "./fixtures/checkbox-group-in-field.svelte";
import CheckboxGroupInForm from "./fixtures/checkbox-group-in-form.svelte";
import CheckboxGroupMutations from "./fixtures/checkbox-group-mutations.svelte";

const submit = () => userEvent.click(page.getByText("Submit"));

const hasB = (value: unknown) => ((value as string[]).includes("b") ? "has b" : null);

describe("CheckboxGroup", () => {
	describe("bind:value", () => {
		it("writes the value a press makes", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				initial: ["a"],
				checkboxes: [{ props: { value: "a" } }, { props: { value: "b", "data-testid": "b" } }],
			});

			await userEvent.click(screen.getByTestId("b"));

			await expect.poll(() => screen.component.getValue()).toEqual(["a", "b"]);
		});

		it("writes defaultValue to a bound undefined value", async () => {
			const screen = await render(CheckboxGroupDemo, {
				binding: true,
				group: { defaultValue: ["a"] },
				checkboxes: [{ props: { value: "a", "data-testid": "a" } }],
			});

			expect(screen.component.getValue()).toEqual(["a"]);
			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");
		});

		describe("an array mutated in place", () => {
			it("is validated again and marks the field dirty", async () => {
				const validate = vi.fn(hasB);
				const screen = await render(CheckboxGroupMutations, { initial: ["a"], validate });

				await userEvent.click(screen.getByText("push b"));
				flushSync();

				await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
				expect(validate).toHaveBeenLastCalledWith(["a", "b"], {});
				await expect.element(screen.getByTestId("group")).toHaveAttribute("data-dirty", "");
				await expect.element(screen.getByTestId("group")).toHaveAttribute("data-invalid", "");
			});

			it("is seen at each mutation after a user's change", async () => {
				const validate = vi.fn(hasB);
				const screen = await render(CheckboxGroupMutations, { initial: ["a"], validate });

				await userEvent.click(screen.getByTestId("c"));
				await userEvent.click(screen.getByText("clear"));
				flushSync();
				expect(validate).toHaveBeenLastCalledWith([], {});

				await userEvent.click(screen.getByText("push b"));
				flushSync();
				await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
				expect(validate).toHaveBeenLastCalledWith(["b"], {});
				await expect.element(screen.getByTestId("group")).toHaveAttribute("data-invalid", "");
			});

			it("is seen after a press", async () => {
				const screen = await render(CheckboxGroupMutations, { initial: ["a"] });

				await userEvent.click(screen.getByTestId("c"));
				await userEvent.click(screen.getByText("push b"));
				flushSync();

				expect(screen.component.getValue()).toEqual(["a", "c", "b"]);
				await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
			});

			it("keeps the pushed item when a press changes the value", async () => {
				const screen = await render(CheckboxGroupMutations, { initial: ["a"] });

				await userEvent.click(screen.getByTestId("c"));
				await userEvent.click(screen.getByText("push b"));
				await userEvent.click(screen.getByTestId("a"));
				flushSync();

				expect(screen.component.getValue()).toEqual(["c", "b"]);
				await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
				await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "false");
			});
		});

		it("empties the group when the binding becomes undefined", async () => {
			const screen = await render(CheckboxGroupMutations, { initial: ["a"] });
			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");

			await userEvent.click(screen.getByText("unset"));
			flushSync();

			expect(screen.component.getValue()).toBe(undefined);
			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "false");
		});

		// Known limitation (see checkbox-group.reactivity.test.ts): a binding that only held the value
		// the group wrote into it reads as an unbound prop, so `undefined` keeps the selection.
		it("keeps its value when a binding seeded from defaultValue becomes undefined", async () => {
			const screen = await render(CheckboxGroupMutations, { defaultValue: ["a"] });

			await userEvent.click(screen.getByText("unset"));
			flushSync();

			expect(screen.component.getValue()).toBe(undefined);
			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");
		});

		it.each([false, true])(
			"writes an array of its own to an unset binding (raw=%s)",
			async (raw) => {
				const screen = await render(CheckboxGroupMutations, { raw });

				await userEvent.click(screen.getByText("push b"));
				expect(screen.component.getValue()).toEqual(["b"]);

				await screen.rerender({ second: true });
				await expect.element(screen.getByTestId("second")).toHaveAttribute("aria-checked", "false");
			},
		);
	});

	describe("a bound value with no checkbox mounted", () => {
		it("clears its custom error once its bound value makes it valid", async () => {
			const handleSubmit = vi.fn();
			const validate = vi.fn((value: unknown) =>
				(value as string[]).length > 0 ? null : "required",
			);
			const screen = await render(CheckboxGroupInForm, {
				form: { onFormSubmit: handleSubmit },
				field: { name: "group", validate },
				errors: [{}],
				binding: true,
				initial: [],
				setters: { Select: ["one"] },
				checkboxes: [{ props: { value: "one" } }],
			});

			await submit();
			expect(screen.getByText("required").query()).not.toBe(null);

			await screen.rerender({ checkboxes: [] });
			await userEvent.click(screen.getByText("Select"));

			await expect.poll(() => screen.getByText("required").query()).toBe(null);

			await submit();
			expect(handleSubmit).toHaveBeenCalledOnce();
		});

		it.each(["onSubmit", "onBlur"] as const)(
			"doesn't validate a change of its bound value in %s mode",
			async (validationMode) => {
				const validate = vi.fn(() => "invalid");
				const screen = await render(CheckboxGroupInForm, {
					field: { name: "group", validationMode, validate },
					binding: true,
					initial: [],
					setters: { Select: ["one"] },
					checkboxes: [{ props: { value: "one" } }],
				});

				await screen.rerender({ checkboxes: [] });
				validate.mockClear();
				await userEvent.click(screen.getByText("Select"));

				expect(validate).not.toHaveBeenCalled();

				await submit();

				expect(validate).toHaveBeenCalledExactlyOnceWith(["one"], { group: [] });
			},
		);

		it.each(["onSubmit", "onBlur"] as const)(
			"keeps to %s mode when a controlled group starts without checkboxes",
			async (validationMode) => {
				const validate = vi.fn(() => "invalid");
				const screen = await render(CheckboxGroupInForm, {
					field: { name: "group", validationMode, validate },
					binding: true,
					initial: [],
					setters: { "Select one": ["one"], "Select two": ["two"] },
				});

				validate.mockClear();
				await userEvent.click(screen.getByText("Select one"));

				expect(validate).not.toHaveBeenCalled();

				await submit();

				expect(validate).toHaveBeenCalledExactlyOnceWith(["one"], { group: [] });

				await userEvent.click(screen.getByText("Select two"));

				expect(validate).toHaveBeenCalledTimes(validationMode === "onSubmit" ? 2 : 1);
			},
		);
	});

	describe("in a Field outside a Form", () => {
		// Outside a Form a validator's second argument is `{}`.
		it("validates its bound value on each change in onChange mode", async () => {
			const validate = vi.fn(() => null);
			const screen = await render(CheckboxGroupInField, {
				field: { name: "group", validationMode: "onChange", validate },
				binding: true,
				initial: [],
				setters: { Select: ["one"] },
			});
			validate.mockClear();

			await userEvent.click(screen.getByText("Select"));

			expect(validate).toHaveBeenCalledExactlyOnceWith(["one"], {});
		});

		it("is validated empty through bind:this on Field.Root", async () => {
			const validate = vi.fn(() => "invalid");
			const screen = await render(CheckboxGroupInField, {
				field: { name: "group", validate },
				group: { defaultValue: [] },
			});
			validate.mockClear();

			screen.component.validateField();
			flushSync();

			expect(validate).toHaveBeenCalledExactlyOnceWith([], {});
		});
	});
});
