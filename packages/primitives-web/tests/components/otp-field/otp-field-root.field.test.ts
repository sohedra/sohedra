// OTPField.Root in a Field: its label and description, validation when focus leaves it, and the
// focused state the Field and the Root show, also when focus leaves without a blur event (the
// focused slot is disabled or unmounts).
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import type { SlotSpec } from "./fixtures/otp-field-demo.svelte";
import OTPFieldInField from "./fixtures/otp-field-in-field.svelte";
import OTPFieldInFieldset from "./fixtures/otp-field-in-fieldset.svelte";

/** Renders the demo in a Field and returns its slots. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(OTPFieldInField, props);
	return { screen, slots: screen.getByRole("textbox") };
}

function slotSpecs(count: number): SlotSpec[] {
	return Array.from({ length: count }, () => ({}));
}

describe("OTPField.Root", () => {
	describe("Field", () => {
		it("associates Field.Label with the first slot", async () => {
			const { screen, slots } = await setup({ field: {}, fieldLabel: "Verification code" });

			const label = screen.getByText("Verification code");

			await expect
				.element(label)
				.toHaveAttribute("for", (slots.first().element() as HTMLElement).id);
		});

		it("applies the Field description to the group", async () => {
			const { screen } = await setup({
				field: {},
				fieldLabel: "Verification code",
				description: "Enter the code.",
				"aria-describedby": "external-description",
			});

			const label = screen.getByTestId("label").element();
			const description = screen.getByTestId("description").element();
			const group = screen.getByRole("group", { name: "Verification code" });

			await expect.element(group).toHaveAttribute("aria-labelledby", label.id);
			await expect
				.element(group)
				.toHaveAttribute("aria-describedby", `external-description ${description.id}`);
		});

		it("validates the latest value only after focus leaves the OTP field in onBlur mode", async () => {
			const validate = vi.fn(() => null);

			const { screen, slots } = await setup({
				form: {},
				field: { name: "otp", validationMode: "onBlur", validate },
				validationType: "none",
				outside: "Outside",
			});

			await userEvent.click(slots.first());
			await userEvent.keyboard("1");
			await expect.element(slots.nth(1)).toHaveFocus();

			// Focus moves to another slot, which isn't leaving the field.
			await userEvent.click(slots.first());
			expect(validate).not.toHaveBeenCalled();

			await userEvent.click(screen.getByRole("button", { name: "Outside" }));

			await vi.waitFor(() => expect(validate).toHaveBeenCalledTimes(1));
			expect(validate.mock.calls[0]).toEqual(["1", { otp: "1" }]);
		});
		it("is left from a button in it too, in onBlur mode", async () => {
			const validate = vi.fn(() => null);
			const { screen, slots } = await setup({
				field: { name: "otp", validationMode: "onBlur", validate, "data-testid": "field" },
				inside: "Clear",
				outside: "Outside",
			});
			const field = screen.getByTestId("field");

			await userEvent.click(slots.first());
			await userEvent.click(screen.getByRole("button", { name: "Clear" }));
			// Longer than the field takes to know where focus went.
			await new Promise((resolve) => setTimeout(resolve, 50));
			await expect.element(field).toHaveAttribute("data-focused", "");
			expect(validate).not.toHaveBeenCalled();

			await userEvent.click(screen.getByRole("button", { name: "Outside" }));

			await expect.element(field).toHaveAttribute("data-touched", "");
			await expect.element(field).not.toHaveAttribute("data-focused");
			expect(validate).toHaveBeenCalledTimes(1);
		});

		it("validates in onBlur mode when the window loses focus, though the slot stays active", async () => {
			const validate = vi.fn(() => null);
			const { slots } = await setup({
				form: {},
				field: { name: "otp", validationMode: "onBlur", validate },
				validationType: "none",
			});
			const slot = slots.first().element() as HTMLInputElement;
			slot.focus();

			// A browser's window blur: the element's blur, without a relatedTarget, then the window's.
			dispatch(slot, "blur");
			dispatch(window, "blur");

			expect(document.activeElement).toBe(slot);
			await vi.waitFor(() => expect(validate).toHaveBeenCalledTimes(1));
		});
	});

	describe("[data-focused] without a blur event", () => {
		it("is removed when the focused field becomes disabled", async () => {
			const props = { field: { "data-testid": "field" }, "data-testid": "first" };
			const { screen, slots } = await setup(props);

			await userEvent.click(slots.first());

			await expect.element(screen.getByTestId("field")).toHaveAttribute("data-focused", "");
			await expect.element(screen.getByTestId("first")).toHaveAttribute("data-focused", "");

			await screen.rerender({ ...props, disabled: true });

			await expect.element(screen.getByTestId("field")).not.toHaveAttribute("data-focused");
			await expect.element(screen.getByTestId("first")).not.toHaveAttribute("data-focused");
		});

		it("is removed when the focused field unmounts", async () => {
			const props = { field: { "data-testid": "field" }, slots: slotSpecs(6) };
			const { screen, slots } = await setup(props);

			await userEvent.click(slots.first());

			await expect.element(screen.getByTestId("field")).toHaveAttribute("data-focused", "");

			await screen.rerender({
				...props,
				slots: slotSpecs(6).map((spec) => ({ ...spec, show: false })),
			});

			await expect.element(screen.getByTestId("field")).not.toHaveAttribute("data-focused");
		});

		it("is kept when a previously focused slot unmounts after focus moves to a sibling", async () => {
			// `length` and the rendered slots disagree for a moment, which warns.
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				const keyed = (show: boolean): SlotSpec[] => [
					{ key: "first", show },
					{ key: "second" },
					{ key: "third" },
				];
				const props = {
					field: { "data-testid": "field" },
					length: 3,
					defaultValue: "1",
					"data-testid": "otp",
				};
				const { screen, slots } = await setup({ ...props, slots: keyed(true) });
				// The element, not its place: once the first slot unmounts, it is the first.
				const second = slots.nth(1).element() as HTMLInputElement;

				await userEvent.click(slots.first());
				await userEvent.click(second);

				await expect.element(second).toHaveFocus();
				await expect.element(screen.getByTestId("field")).toHaveAttribute("data-focused", "");
				await expect.element(screen.getByTestId("otp")).toHaveAttribute("data-focused", "");

				await screen.rerender({ ...props, length: 2, slots: keyed(false) });

				await expect.element(second).toHaveFocus();
				await expect.element(screen.getByTestId("field")).toHaveAttribute("data-focused", "");
				await expect.element(screen.getByTestId("otp")).toHaveAttribute("data-focused", "");
			} finally {
				warnSpy.mockRestore();
			}
		});

		it("is removed when the focused slot unmounts but its field remains", async () => {
			// Unmounting one slot leaves `length` out of sync with the rendered inputs.
			const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

			try {
				const specs = (firstMounted: boolean): SlotSpec[] => [
					{ key: "first", show: firstMounted },
					{ key: "second" },
					{ key: "third" },
				];
				const props = { field: { "data-testid": "field" }, length: 3, "data-testid": "otp" };
				const { screen, slots } = await setup({ ...props, slots: specs(true) });

				await userEvent.click(slots.first());
				await expect.element(screen.getByTestId("field")).toHaveAttribute("data-focused", "");
				await expect.element(screen.getByTestId("otp")).toHaveAttribute("data-focused", "");

				await screen.rerender({ ...props, slots: specs(false) });

				await expect.element(screen.getByTestId("field")).not.toHaveAttribute("data-focused");
				await expect.element(screen.getByTestId("otp")).not.toHaveAttribute("data-focused");
			} finally {
				warnSpy.mockRestore();
			}
		});
	});
});

describe("OTPField.Root in a Fieldset", () => {
	it("is disabled in a disabled Fieldset, outside a Field", async () => {
		const screen = await render(OTPFieldInFieldset, { disabled: true });
		const first = screen.getByRole("textbox").first();

		await expect.element(screen.getByTestId("root")).toHaveAttribute("data-disabled");
		await expect.element(first).toHaveAttribute("data-disabled");
		await expect.element(first).toHaveAttribute("disabled");
	});

	it("stays enabled in an enabled Fieldset", async () => {
		const screen = await render(OTPFieldInFieldset, { disabled: false });
		const first = screen.getByRole("textbox").first();

		await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-disabled");

		await userEvent.type(first, "1");

		await expect.element(first).toHaveValue("1");
	});
});
