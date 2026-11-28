// Field.Control: validating on change, filled and dirty state, defaultValue, canceled changes,
// the focused state, its id, and its value through bind:value and onValueChange.
import { createRawSnippet, flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import {
	blur,
	byTestId,
	change,
	click,
	createDeferredValidator,
	flushMicrotasks,
	focus,
} from "./field-test-utils.js";
import FieldBoundValue from "./fixtures/field-bound-value.svelte";
import FieldBoundFixture from "./fixtures/field-bound.svelte";
import FieldControlInForm from "./fixtures/field-control-in-form.svelte";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldSwapFixture from "./fixtures/field-swap.svelte";

describe("Field.Control", () => {
	const root = () => byTestId("root");
	const control = () => byTestId<HTMLInputElement>("control");

	it("validates once when changed by the user", async () => {
		const validate = vi.fn();

		await render(FieldFixture, { root: { validationMode: "onChange", validate } });

		change(control(), "a");

		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe("a");
	});

	it("validates once when a controlled value is changed by the user", async () => {
		const validate = vi.fn(() => null);

		await render(FieldBoundFixture, {
			initial: "",
			root: { validationMode: "onChange", validate },
		});

		change(control(), "a");

		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("clears dirty state when a numeric controlled value returns to its initial value", async () => {
		await render(FieldBoundFixture, { initial: 5, numeric: true });

		expect(root()).not.toHaveAttribute("data-dirty");

		change(control(), "56");

		expect(root()).toHaveAttribute("data-dirty", "");
		expect(byTestId("value")).toHaveTextContent("56");

		change(control(), "5");

		expect(root()).not.toHaveAttribute("data-dirty");
	});

	it("syncs state and validates when the controlled value changes programmatically", async () => {
		const validate = vi.fn((_value: unknown) => null);

		await render(FieldBoundFixture, {
			initial: "",
			root: { validationMode: "onChange", validate },
		});

		click(page.getByRole("button", { name: "set" }).element() as HTMLElement);

		expect(root()).toHaveAttribute("data-filled", "");
		expect(root()).toHaveAttribute("data-dirty", "");
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe("external");
	});

	it("validates the final controlled value when it is normalized on blur", async () => {
		const validate = vi.fn((value: unknown) =>
			String(value).includes("@") ? null : "Invalid email",
		);

		await render(FieldBoundFixture, {
			initial: "",
			root: { validationMode: "onBlur", validate },
			onBlurValue: (value: string) => value.trim(),
			errors: [{}],
		});

		focus(control());
		change(control(), "foo ");
		blur(control());

		await flushMicrotasks();

		expect(validate.mock.lastCall?.[0]).toBe("foo");
		await expect.element(page.getByText("Invalid email")).toBeInTheDocument();
	});

	it("keeps the final async validation when a controlled value is normalized on blur", async () => {
		const { validate: deferred, byValue } = createDeferredValidator();
		const validate = vi.fn(deferred);

		await render(FieldBoundFixture, {
			initial: "",
			root: { validationMode: "onBlur", validate },
			onBlurValue: (value: string) => value.trim(),
			errors: [{}],
		});

		focus(control());
		change(control(), "foo ");
		blur(control());

		await flushMicrotasks();

		expect(validate).toHaveBeenCalledTimes(2);
		expect(validate.mock.lastCall?.[0]).toBe("foo");

		byValue.foo("Invalid email");
		await flushMicrotasks();

		expect(page.getByText("Invalid email").query()).not.toBe(null);

		byValue["foo "]("Stale error");
		await flushMicrotasks();

		expect(page.getByText("Invalid email").query()).not.toBe(null);
	});

	it("does not validate when a controlled value is reset to the initial value on blur", async () => {
		await render(FieldBoundFixture, {
			initial: "",
			root: { validationMode: "onBlur" },
			control: { required: true },
			onBlurValue: () => "",
			errors: [{ match: "valueMissing", text: "Required" }],
		});

		focus(control());
		change(control(), "foo");
		blur(control());

		await flushMicrotasks();

		expect(page.getByText("Required").query()).toBe(null);
	});

	it("sets filled state on mount when the control is prefilled", async () => {
		await render(FieldFixture, { control: { defaultValue: "foo" } });

		expect(root()).toHaveAttribute("data-filled", "");
	});

	it("does not set filled state on mount for an empty controlled value", async () => {
		await render(FieldFixture, { control: { value: "", onValueChange: () => {} } });

		expect(root()).not.toHaveAttribute("data-filled");
	});

	it("clears filled state when a controlled control remounts empty", async () => {
		await render(FieldSwapFixture, {
			first: { value: "value", onValueChange: () => {} },
			second: { value: "", onValueChange: () => {} },
		});

		expect(root()).toHaveAttribute("data-filled", "");

		click(page.getByRole("button", { name: "swap" }).element() as HTMLElement);

		expect(root()).not.toHaveAttribute("data-filled");
	});

	it("clears filled state when an uncontrolled control remounts empty", async () => {
		await render(FieldSwapFixture, {
			first: { defaultValue: "value" },
			second: { defaultValue: "" },
		});

		expect(root()).toHaveAttribute("data-filled", "");

		click(page.getByRole("button", { name: "swap" }).element() as HTMLElement);

		expect(root()).not.toHaveAttribute("data-filled");
	});

	it("forwards a changing defaultValue without warning", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			const { rerender } = await render(FieldFixture, { control: { defaultValue: "" } });

			expect(root()).not.toHaveAttribute("data-filled");

			await rerender({ control: { defaultValue: "value" } });
			flushSync();

			expect(control()).toHaveValue("value");
			expect(root()).toHaveAttribute("data-filled", "");
			expect(errorSpy).not.toHaveBeenCalled();
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("keeps filled state from the edited value when defaultValue changes", async () => {
		const { rerender } = await render(FieldFixture, { control: { defaultValue: "" } });

		const input = control();
		change(input, "typed");
		expect(root()).toHaveAttribute("data-filled", "");

		await rerender({ control: { defaultValue: "next" } });
		await rerender({ control: { defaultValue: "" } });
		flushSync();

		expect(input).toHaveValue("typed");
		expect(root()).toHaveAttribute("data-filled", "");
	});

	it("sets filled state from a controlled value on a custom element", async () => {
		await render(FieldFixture, {
			control: { value: "value", onValueChange: () => {}, render: divSnippet },
		});

		expect(root()).toHaveAttribute("data-filled", "");
	});

	it("does not validate when the change is canceled", async () => {
		const validate = vi.fn(() => null);

		await render(FieldFixture, {
			root: { validationMode: "onChange", validate },
			control: {
				onValueChange: (_value: string, details: { cancel: () => void }) => details.cancel(),
			},
		});

		change(control(), "a");

		expect(validate).not.toHaveBeenCalled();
		// The canceled change doesn't happen.
		expect(control()).toHaveValue("");
		expect(root()).not.toHaveAttribute("data-dirty");
	});

	it("does not clear errors or validate when change is prevented", async () => {
		const validate = vi.fn();
		const handleValueChange = vi.fn();

		await render(FieldControlInForm, {
			errors: { message: "Server error" },
			root: { name: "message", validationMode: "onChange", validate },
			control: { onValueChange: handleValueChange },
			withError: true,
		});

		const input = control();
		input.addEventListener("input", (event) => event.preventDefault(), {
			capture: true,
			once: true,
		});
		input.value = "a";
		input.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
		flushSync();

		expect(handleValueChange).toHaveBeenCalledTimes(1);
		expect(validate).not.toHaveBeenCalled();
		expect(page.getByText("Server error").query()).not.toBe(null);
	});

	it("validates when Enter is pressed outside a form", async () => {
		const validate = vi.fn(() => null);

		await render(FieldFixture, { root: { validate }, control: { defaultValue: "a" } });

		focus(control());
		control().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
		flushSync();

		expect(validate).toHaveBeenCalledTimes(1);
	});

	it("shows a required error when a prefilled value is cleared", async () => {
		await render(FieldFixture, {
			root: { validationMode: "onChange" },
			control: { defaultValue: "value", required: true },
			errors: [{ match: "valueMissing", text: "Required" }],
		});

		change(control(), "");

		expect(control()).toHaveAttribute("aria-invalid", "true");
		expect(page.getByText("Required").query()).not.toBe(null);
	});

	describe("[data-focused]", () => {
		const label = () => byTestId("label");

		it("is removed when the focused control becomes disabled", async () => {
			const { rerender } = await render(FieldFixture, { label: {} });

			focus(control());

			expect(root()).toHaveAttribute("data-focused", "");
			expect(control()).toHaveAttribute("data-focused", "");

			await rerender({ control: { disabled: true } });
			flushSync();

			expect(root()).not.toHaveAttribute("data-focused");
			expect(control()).not.toHaveAttribute("data-focused");
			expect(label()).not.toHaveAttribute("data-focused");
		});

		it("is removed when the field root becomes disabled", async () => {
			const { rerender } = await render(FieldFixture);

			focus(control());
			expect(root()).toHaveAttribute("data-focused", "");

			await rerender({ root: { disabled: true } });
			flushSync();

			expect(root()).not.toHaveAttribute("data-focused");
		});

		it("can be re-acquired after the control is re-enabled", async () => {
			const { rerender } = await render(FieldFixture, { label: {} });

			const input = control();
			focus(input);
			expect(root()).toHaveAttribute("data-focused", "");

			await rerender({ control: { disabled: true } });
			flushSync();
			expect(root()).not.toHaveAttribute("data-focused");

			focus(byTestId("outside"));

			await rerender({ control: { disabled: false } });
			flushSync();
			expect(root()).not.toHaveAttribute("data-focused");

			focus(input);
			expect(root()).toHaveAttribute("data-focused", "");
		});

		it("is removed when the focused control unmounts", async () => {
			const { rerender } = await render(FieldFixture, { label: {} });

			focus(control());

			expect(root()).toHaveAttribute("data-focused", "");

			await rerender({ mounted: false });
			flushSync();

			expect(root()).not.toHaveAttribute("data-focused");
			expect(label()).not.toHaveAttribute("data-focused");
		});
	});

	describe("id", () => {
		it("updates the label association when the control is swapped", async () => {
			await render(FieldSwapFixture, { label: {}, first: { id: "a" }, second: { id: "b" } });

			expect(control()).toHaveAttribute("id", "a");
			expect(byTestId("label")).toHaveAttribute("for", "a");

			click(page.getByRole("button", { name: "swap" }).element() as HTMLElement);

			expect(control()).toHaveAttribute("id", "b");
			expect(byTestId("label")).toHaveAttribute("for", "b");
		});
	});

	// The value API follows Svelte's `bind:value`.
	describe("value", () => {
		it("writes the user's value through bind:value", async () => {
			await render(FieldBoundFixture, { initial: "" });

			await userEvent.type(page.getByTestId("control"), "abc");

			await expect.element(page.getByTestId("value")).toHaveTextContent("abc");
		});

		it("writes defaultValue to an empty binding", async () => {
			await render(FieldBoundFixture, { control: { defaultValue: "start" } });

			expect(control()).toHaveValue("start");
			expect(byTestId("value")).toHaveTextContent("start");
		});

		it("calls onValueChange before the value is set, and keeps the value when canceled", async () => {
			const calls: Array<[string, string]> = [];
			await render(FieldBoundFixture, {
				initial: "a",
				control: {
					onValueChange(value: string, details: { cancel: () => void }) {
						calls.push([value, byTestId("value").textContent ?? ""]);
						if (value === "ab") {
							details.cancel();
						}
					},
				},
			});

			change(control(), "ab");

			expect(calls).toEqual([["ab", "a"]]);
			expect(control()).toHaveValue("a");
			expect(byTestId("value")).toHaveTextContent("a");

			change(control(), "ac");

			expect(control()).toHaveValue("ac");
			expect(byTestId("value")).toHaveTextContent("ac");
		});
	});
});

// An `input` event whose text equals the value is no change, so `onValueChange` is not called.
describe("Field.Control input with the current text", () => {
	it("does not call onValueChange, and still does for a different text", async () => {
		const onValueChange = vi.fn();
		await render(FieldBoundValue, { initial: "abc", mode: "one-way", control: { onValueChange } });
		const input = byTestId<HTMLInputElement>("control");

		input.dispatchEvent(new Event("input", { bubbles: true }));
		expect(onValueChange).not.toHaveBeenCalled();

		input.value = "abcd";
		input.dispatchEvent(new Event("input", { bubbles: true }));
		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(onValueChange.mock.calls[0]![0]).toBe("abcd");
	});
});

/** A render snippet that spreads nothing onto a `<div>`. */
const divSnippet = createRawSnippet(() => ({ render: () => "<div></div>" }));
