// What only Svelte has in Field: bind:value and the values it writes, a value set from outside,
// normalized on blur or stored by the change handler, its empty values, and render snippets.

import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { deferredValidator } from "../../kit/kit-form.js";
import { nextTask } from "../../kit/kit-frames.js";
import FieldBound from "./fixtures/field-bound.svelte";
import FieldRenderSnippets from "./fixtures/field-render-snippets.svelte";

/** The bound field, with its parts. */
async function setup(props: ComponentProps<typeof FieldBound> = {}) {
	const screen = await render(FieldBound, props);
	return {
		screen,
		root: screen.getByTestId("root"),
		control: screen.getByRole("textbox"),
		value: screen.getByTestId("value"),
		button: (name: string) => screen.getByRole("button", { name }),
	};
}

describe("Field.Control", () => {
	describe("bind:value", () => {
		it("writes the user's value to the binding", async () => {
			const { control, value } = await setup({ initial: "" });

			await userEvent.type(control, "abc");

			await expect.element(value).toHaveTextContent("abc");
		});

		it("writes defaultValue to an empty binding", async () => {
			const { control, value } = await setup({ control: { defaultValue: "start" } });

			await expect.element(control).toHaveValue("start");
			await expect.element(value).toHaveTextContent("start");
		});

		it("validates once when the user changes a bound value", async () => {
			const validate = vi.fn(() => null);
			const { control } = await setup({
				initial: "",
				root: { validationMode: "onChange", validate },
			});

			await userEvent.fill(control, "a");

			await expect.poll(() => validate).toHaveBeenCalledTimes(1);
		});

		it("calls onValueChange before the binding is written, and keeps it when cancelled", async () => {
			const calls: Array<[string, string]> = [];
			const { screen, control, value } = await setup({
				initial: "a",
				control: {
					onValueChange(next: string, details: { cancel: () => void }) {
						calls.push([next, screen.getByTestId("value").element().textContent ?? ""]);
						if (next === "ab") {
							details.cancel();
						}
					},
				},
			});

			await userEvent.fill(control, "ab");

			expect(calls).toEqual([["ab", "a"]]);
			await expect.element(control).toHaveValue("a");
			await expect.element(value).toHaveTextContent("a");

			await userEvent.fill(control, "ac");

			await expect.element(control).toHaveValue("ac");
			await expect.element(value).toHaveTextContent("ac");
		});

		it("clears dirty when a number binding returns to its initial value", async () => {
			const { root, control, value } = await setup({ initial: 5, mode: "numeric" });

			await expect.element(root).not.toHaveAttribute("data-dirty");

			await userEvent.fill(control, "56");

			await expect.element(root).toHaveAttribute("data-dirty", "");
			await expect.element(value).toHaveTextContent("56");

			await userEvent.fill(control, "5");

			await expect.element(root).not.toHaveAttribute("data-dirty");
		});
	});

	describe("when the bound value is set from outside", () => {
		it("syncs the field's state and validates", async () => {
			const validate = vi.fn((_value: unknown) => null);
			const { root, button } = await setup({
				initial: "",
				root: { validationMode: "onChange", validate },
			});

			await userEvent.click(button("set"));

			await expect.element(root).toHaveAttribute("data-filled", "");
			await expect.element(root).toHaveAttribute("data-dirty", "");
			expect(validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe("external");
		});

		it("shows data-filled while it holds a value", async () => {
			const { control, button } = await setup({ initial: "", setTo: "test" });

			await expect.element(control).not.toHaveAttribute("data-filled", "");

			await userEvent.click(button("set"));
			await expect.element(control).toHaveAttribute("data-filled", "");

			await userEvent.click(button("clear"));
			await expect.element(control).not.toHaveAttribute("data-filled", "");
		});
	});

	describe("when the bound value is normalized on blur", () => {
		it("validates the normalized value", async () => {
			const validate = vi.fn((value: unknown) =>
				String(value).includes("@") ? null : "Invalid email",
			);
			const { screen, control } = await setup({
				initial: "",
				root: { validationMode: "onBlur", validate },
				onBlurValue: (value: string) => value.trim(),
			});

			await userEvent.click(control);
			await userEvent.fill(control, "foo ");
			await userEvent.tab();

			await expect.poll(() => validate.mock.lastCall?.[0]).toBe("foo");
			await expect.element(screen.getByText("Invalid email")).toBeInTheDocument();
		});

		it("keeps the async result for the normalized value", async () => {
			const { validate: deferred, byValue } = deferredValidator();
			const validate = vi.fn(deferred);
			const { screen, control } = await setup({
				initial: "",
				root: { validationMode: "onBlur", validate },
				onBlurValue: (value: string) => value.trim(),
			});

			await userEvent.click(control);
			await userEvent.fill(control, "foo ");
			await userEvent.tab();

			await expect.poll(() => validate).toHaveBeenCalledTimes(2);
			expect(validate.mock.lastCall?.[0]).toBe("foo");

			byValue.foo!("Invalid email");

			await expect.poll(() => screen.getByText("Invalid email").query()).not.toBe(null);

			byValue["foo "]!("Stale error");
			await nextTask();

			expect(screen.getByText("Invalid email").query()).not.toBe(null);
		});

		it("doesn't validate a value put back to the initial one", async () => {
			const { screen, control } = await setup({
				initial: "",
				root: { validationMode: "onBlur" },
				control: { required: true },
				onBlurValue: () => "",
				error: { match: "valueMissing" },
				errorText: "Required",
			});

			await userEvent.click(control);
			await userEvent.fill(control, "foo");
			await userEvent.tab();
			await nextTask();

			expect(screen.getByText("Required").query()).toBe(null);
		});
	});

	// Empty values follow a native `bind:value`.
	describe("empty values", () => {
		it.each(["null", "undefined"])(
			"clears a bound control when the value is set to %s",
			async (empty) => {
				const { root, control, value, button } = await setup({ initial: "text", json: true });
				await expect.element(control).toHaveValue("text");
				await expect.element(root).toHaveAttribute("data-filled");

				await userEvent.click(button(empty));

				await expect.element(control).toHaveValue("");
				await expect.element(value).toHaveTextContent(empty);
				await expect.element(root).not.toHaveAttribute("data-filled");
			},
		);

		it.each(["null", "undefined"])(
			"clears a one-way control when its value is set to %s",
			async (empty) => {
				const { root, control, button } = await setup({
					initial: "text",
					mode: "one-way",
					json: true,
				});

				await userEvent.click(button(empty));

				await expect.element(control).toHaveValue("");
				await expect.element(root).not.toHaveAttribute("data-filled");
			},
		);

		it("writes an emptied text field as an empty string", async () => {
			const { control, value } = await setup({ initial: "text", json: true });

			await userEvent.clear(control);

			await expect.element(value).toHaveTextContent('""');
		});

		it.each([null, undefined])(
			"takes defaultValue for a %s binding on the first render and writes it",
			async (initial) => {
				const { control, value } = await setup({
					initial,
					control: { defaultValue: "start" },
					json: true,
				});

				await expect.element(control).toHaveValue("start");
				await expect.element(value).toHaveTextContent('"start"');
			},
		);

		it("leaves an empty binding undefined without defaultValue", async () => {
			const { control, value } = await setup({ json: true });

			await expect.element(value).toHaveTextContent("undefined");
			await expect.element(control).toHaveValue("");

			await userEvent.fill(control, "a");
			await expect.element(value).toHaveTextContent('"a"');
		});
	});

	describe("when onValueChange stores another value", () => {
		it("shows the value the change handler stored, not the typed one", async () => {
			const { root, control, value } = await setup({ initial: "", mode: "upper", json: true });

			await userEvent.fill(control, "ab");

			await expect.element(value).toHaveTextContent('"AB"');
			await expect.element(control).toHaveValue("AB");
			await expect.element(root).toHaveAttribute("data-filled");
		});
	});
});

describe("Field render snippets", () => {
	it("receive the part's content as children", async () => {
		const screen = await render(FieldRenderSnippets);
		const description = screen.getByTestId("description");
		const control = screen.getByRole("textbox");

		await expect.element(description).toHaveTextContent("About the field");
		expect(description.element().tagName).toBe("SPAN");

		await userEvent.fill(control, "bad");

		// Field.Error's built-in message survives the element replacement.
		const error = screen.getByTestId("error");
		await expect.element(error).toHaveTextContent("Bad value");
		expect(error.element().tagName).toBe("P");
		expect(control.element().getAttribute("aria-describedby")).toBe(
			`${description.element().id} ${error.element().id}`,
		);
	});
});
