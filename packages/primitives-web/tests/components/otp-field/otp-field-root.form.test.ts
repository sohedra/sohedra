// OTPField.Root in a form: the hidden input that holds its value and native validity, its size, the
// `input` and `change` events it fires for the user's entries, what browser autofill sets on it,
// automatic submission when the code completes (also from Sohedra's Form and other forms), a reset.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText, recordInputEvents } from "../../kit/kit-form.js";
import OTPFieldInField from "./fixtures/otp-field-in-field.svelte";
import OTPFieldInForm from "./fixtures/otp-field-in-form.svelte";
import OTPFieldTwoForms from "./fixtures/otp-field-two-forms.svelte";

/** Renders the demo (in a native form or a Field) and returns its slots and what they show. */
async function setup(Fixture: typeof OTPFieldInForm, props: Record<string, unknown> = {}) {
	const screen = await render(Fixture, props);
	const slots = screen.getByRole("textbox");
	const values = () => (slots.elements() as HTMLInputElement[]).map((input) => input.value);
	return { screen, slots, values, joined: () => values().join("") };
}

const inForm = (props: Record<string, unknown> = {}) => setup(OTPFieldInForm, props);
const inField = (props: Record<string, unknown> = {}) =>
	setup(OTPFieldInField as typeof OTPFieldInForm, props);

function hiddenInput(name = "otp") {
	return document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
}

/**
 * Gives the hidden input a value as a browser's or a password manager's autofill does. The input
 * is visually hidden and takes no real input, so the value is set and `input` dispatched.
 */
function autofill(text: string) {
	hiddenInput().value = text;
	dispatch(hiddenInput(), "input");
}

/** An `onsubmit` spy that cancels the submission and returns the form's entry for `name`. */
function formDataSpy(name: string) {
	return vi.fn((event: SubmitEvent) => {
		event.preventDefault();
		return new FormData(event.currentTarget as HTMLFormElement).get(name);
	});
}

describe("OTPField.Root", () => {
	describe("in a form", () => {
		it("blocks form submission while the code is incomplete", async () => {
			const { screen } = await inForm({
				nativeForm: { "data-testid": "form" },
				submitButton: true,
				defaultValue: "123",
				name: "otp",
				required: true,
			});

			expect((screen.getByTestId("form").element() as HTMLFormElement).checkValidity()).toBe(false);
		});

		it("allows form submission when the code is complete", async () => {
			const { screen } = await inForm({
				nativeForm: { "data-testid": "form" },
				submitButton: true,
				defaultValue: "123456",
				name: "otp",
				required: true,
			});

			expect((screen.getByTestId("form").element() as HTMLFormElement).checkValidity()).toBe(true);
		});

		it("renders the hidden validation input with the provided name", async () => {
			await inForm({ name: "otp" });

			expect(document.querySelector('input[name="otp"]')).not.toBeNull();
		});

		it("redirects hidden validation input focus to the first visible slot", async () => {
			const { slots } = await inForm({ name: "otp" });

			// A browser focuses an invalid hidden input when a form submits; no key or click can.
			hiddenInput().focus();

			await expect.element(slots.first()).toHaveFocus();
		});
	});

	describe("the hidden input's size", () => {
		it("sits at the viewport's corner with no size while unnamed, until it fails validation", async () => {
			await inForm({ required: true });
			const input = document.querySelector<HTMLInputElement>('input[aria-hidden="true"]')!;
			expect(input.getBoundingClientRect()).toMatchObject({ top: 0, left: 0, width: 0, height: 0 });

			expect(input.checkValidity()).toBe(false);

			expect(input.getBoundingClientRect()).toMatchObject({ width: 1, height: 1 });
		});
	});

	describe("the hidden input's events", () => {
		/** The demo named `otp` in a native form, and the events its hidden input fires from now on. */
		async function setupEvents(props: Record<string, unknown> = {}) {
			const setup = await inForm({ nativeForm: {}, name: "otp", ...props });
			return { ...setup, events: recordInputEvents(hiddenInput()) };
		}

		it("fires input then change, once, when the user types a character", async () => {
			const { slots, joined, events } = await setupEvents();

			await userEvent.click(slots.first());
			await userEvent.keyboard("1");

			await expect.poll(joined).toBe("1");
			expect(events).toEqual(["input 1", "change 1"]);
		});

		it("fires input then change, once, when the user pastes a code", async () => {
			const { slots, joined, events } = await setupEvents();

			await userEvent.click(slots.first());
			pasteText(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			expect(events).toEqual(["input 123456", "change 123456"]);
		});

		it("fires input then change, once, when Backspace deletes a character", async () => {
			const { slots, joined, events } = await setupEvents({ defaultValue: "12" });

			await userEvent.click(slots.nth(1));
			await userEvent.keyboard("{Backspace}");

			await expect.poll(joined).toBe("1");
			expect(events).toEqual(["input 1", "change 1"]);
		});

		it("fires nothing for a value the app sets", async () => {
			const { screen, events } = await setupEvents({ value: "12" });

			await screen.rerender({ value: "123" });

			await expect.poll(() => hiddenInput().value).toBe("123");
			expect(events).toEqual([]);
		});

		it("fires nothing for an entry the app cancels", async () => {
			const { slots, joined, events } = await setupEvents({
				onValueChange: (_value: string, details: { cancel(): void }) => details.cancel(),
			});

			await userEvent.click(slots.first());
			await userEvent.keyboard("1");

			await expect.poll(joined).toBe("");
			expect(events).toEqual([]);
		});

		it("fires nothing more for a value a browser's autofill sets", async () => {
			const { joined, events } = await setupEvents();

			autofill("123456");

			await expect.poll(joined).toBe("123456");
			expect(events).toEqual(["input 123456"]);
		});
	});

	describe("hidden input autofill", () => {
		it("accepts valid hidden-input autofill and moves focus to the first slot when autofill is cleared", async () => {
			const onValueChange = vi.fn();
			const onValueInvalid = vi.fn();
			const { slots, joined } = await inForm({ name: "otp", onValueChange, onValueInvalid });

			autofill("123456");

			await expect.poll(joined).toBe("123456");
			await expect.element(slots.nth(5)).toHaveFocus();
			expect(onValueInvalid).not.toHaveBeenCalled();

			autofill("");

			await expect.poll(joined).toBe("");
			await expect.element(slots.first()).toHaveFocus();
			await expect.element(slots.first()).toHaveAttribute("tabindex", "0");
			await expect.element(slots.nth(5)).toHaveAttribute("tabindex", "-1");
			expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(["123456", ""]);
			expect(onValueInvalid).not.toHaveBeenCalled();
		});

		it("handles password manager autofill through the hidden input", async () => {
			const onValueChange = vi.fn();
			const onValueInvalid = vi.fn();
			const onValueComplete = vi.fn();
			const { slots, values } = await inForm({
				name: "otp",
				onValueChange,
				onValueInvalid,
				onValueComplete,
			});

			autofill("12a34b56");

			await expect.poll(values).toEqual(["1", "2", "3", "4", "5", "6"]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(5).element());
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe("123456");
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("12a34b56");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueComplete.mock.calls.length).toBe(1);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe("123456");
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it("composes validation and custom normalization during hidden input autofill", async () => {
			const onValueChange = vi.fn();
			const onValueInvalid = vi.fn();
			const onValueComplete = vi.fn();
			const { slots, values } = await inForm({
				name: "otp",
				validationType: "alphanumeric",
				normalizeValue: (value: string) => value.toUpperCase(),
				onValueChange,
				onValueInvalid,
				onValueComplete,
			});

			autofill("ab-12 cd!");

			await expect.poll(values).toEqual(["A", "B", "1", "2", "C", "D"]);
			await expect.poll(() => document.activeElement).toBe(slots.nth(5).element());
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe("AB12CD");
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueInvalid).toHaveBeenCalledTimes(1);
			expect(onValueInvalid.mock.calls[0]?.[0]).toBe("ab-12 cd!");
			expect(onValueInvalid.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
			expect(onValueComplete.mock.calls.length).toBe(1);
			expect(onValueComplete.mock.calls[0]?.[0]).toBe("AB12CD");
			expect(onValueComplete.mock.calls[0]?.[1].reason).toBe(REASONS.inputChange);
		});

		it.each([
			{ lockState: "readOnly", ariaInvalid: "true" },
			{ lockState: "disabled", ariaInvalid: null },
		] as const)(
			"ignores hidden-input autofill when $lockState inside Field",
			async ({ lockState, ariaInvalid }) => {
				const onValueChange = vi.fn();
				const onValueInvalid = vi.fn();
				const onValueComplete = vi.fn();

				const { screen, slots, joined } = await inField({
					form: { errors: { otp: "test" } },
					field: { name: "otp" },
					error: true,
					readOnly: lockState === "readOnly",
					disabled: lockState === "disabled",
					onValueChange,
					onValueInvalid,
					onValueComplete,
				});

				expect(hiddenInput()).not.toBeNull();
				await expect.element(screen.getByTestId("error")).toHaveTextContent("test");
				const inputs = slots.elements() as HTMLInputElement[];
				expect(inputs.map((input) => input.getAttribute("aria-invalid"))).toEqual(
					inputs.map(() => ariaInvalid),
				);

				autofill("12a34b56");

				await expect.poll(joined).toBe("");
				expect(onValueChange).not.toHaveBeenCalled();
				expect(onValueInvalid).not.toHaveBeenCalled();
				expect(onValueComplete).not.toHaveBeenCalled();
				await expect.element(screen.getByTestId("error")).toHaveTextContent("test");
			},
		);

		it.each([{ lockState: "readOnly" }, { lockState: "disabled" }] as const)(
			"ignores hidden-input autofill when $lockState outside Field",
			async ({ lockState }) => {
				const onValueChange = vi.fn();
				const onValueInvalid = vi.fn();
				const onValueComplete = vi.fn();

				const { slots, joined } = await inForm({
					readOnly: lockState === "readOnly",
					disabled: lockState === "disabled",
					name: "otp",
					onValueChange,
					onValueInvalid,
					onValueComplete,
				});

				expect(hiddenInput()).not.toBeNull();
				// Without a Field wrapper, nothing marks the inputs invalid.
				const inputs = slots.elements() as HTMLInputElement[];
				expect(inputs.map((input) => input.getAttribute("aria-invalid"))).toEqual(
					inputs.map(() => null),
				);

				autofill("12a34b56");

				await expect.poll(joined).toBe("");
				expect(onValueChange).not.toHaveBeenCalled();
				expect(onValueInvalid).not.toHaveBeenCalled();
				expect(onValueComplete).not.toHaveBeenCalled();
			},
		);
	});

	describe("prop: autoSubmit", () => {
		it("does not auto-submit the owning form when the OTP becomes complete by default", async () => {
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const { slots, joined } = await inForm({ nativeForm: { onsubmit }, submitButton: true });

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			expect(onsubmit).not.toHaveBeenCalled();
		});

		it("submits the completed named OTP value from the owning form when enabled", async () => {
			const onsubmit = formDataSpy("otp");
			const { slots, joined } = await inForm({
				nativeForm: { onsubmit },
				submitButton: true,
				name: "otp",
				required: true,
				autoSubmit: true,
			});

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
			expect(onsubmit.mock.results[0]?.value).toBe("123456");
		});

		it("keeps the completed value when the owning form has no requestSubmit method", async () => {
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const onValueComplete = vi.fn();
			const { screen, slots, joined } = await inForm({
				nativeForm: { "aria-label": "verification", onsubmit },
				name: "otp",
				autoSubmit: true,
				onValueComplete,
			});

			const form = screen.getByRole("form", { name: "verification" }).element();
			Object.defineProperty(form, "requestSubmit", { configurable: true, value: undefined });

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			expect(onValueComplete).toHaveBeenCalledTimes(1);
			expect(onsubmit).not.toHaveBeenCalled();
		});

		it("auto-submits a Sohedra Form", async () => {
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const { slots, joined } = await inField({
				form: { onsubmit },
				field: { name: "otp" },
				autoSubmit: true,
			});

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
		});

		it("blocks an invalid Sohedra Form auto-submit", async () => {
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const { screen, slots, joined } = await inField({
				form: { onsubmit },
				field: { name: "otp", validate: () => "Invalid OTP" },
				error: true,
				autoSubmit: true,
			});

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("Invalid OTP");
			expect(onsubmit).not.toHaveBeenCalled();
		});

		it("keeps focus on the first invalid field when auto-submit is blocked", async () => {
			const { screen, slots } = await inField({
				form: {},
				emailField: true,
				field: { name: "otp" },
				autoSubmit: true,
			});

			const emailInput = screen.getByRole("textbox", { name: "Email" });

			// The slots follow the email field.
			await userEvent.fill(slots.nth(1), "123456");

			await expect.element(emailInput).toHaveAttribute("aria-invalid", "true");
			await expect.element(emailInput).toHaveFocus();
		});

		it("submits its own form when an Input outside a Field mounts later in another form", async () => {
			const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const onOtherSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const screen = await render(OTPFieldTwoForms, { onSubmit, onOtherSubmit });

			await userEvent.fill(screen.getByRole("textbox").first(), "123456");

			await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onOtherSubmit).not.toHaveBeenCalled();
		});

		it("does not submit the owning form before the OTP becomes complete when enabled", async () => {
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const { slots, joined } = await inForm({
				nativeForm: { onsubmit },
				submitButton: true,
				autoSubmit: true,
			});

			await userEvent.fill(slots.first(), "12345");

			await expect.poll(joined).toBe("12345");
			expect(onsubmit).not.toHaveBeenCalled();
		});
	});

	describe("prop: form", () => {
		it("submits an associated external form when used with `autoSubmit`", async () => {
			const onsubmit = formDataSpy("otp");
			const { slots, joined } = await inForm({
				externalForm: { onsubmit },
				form: "verification-form",
				name: "otp",
				autoSubmit: true,
			});

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
			expect(onsubmit.mock.results[0]?.value).toBe("123456");
		});

		it("does not submit an ancestor form when the explicit form id is not a form", async () => {
			const onsubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
			const { slots, joined } = await inForm({
				fakeForm: true,
				nativeForm: { onsubmit },
				form: "verification-form",
				name: "otp",
				autoSubmit: true,
			});

			await userEvent.fill(slots.first(), "123456");

			await expect.poll(joined).toBe("123456");
			expect(onsubmit).not.toHaveBeenCalled();
		});
	});

	// A native reset restores the default without `onValueChange`: it isn't a change the user made.
	describe("form reset", () => {
		it("restores defaultValue in every slot and the hidden input without onValueChange", async () => {
			const onValueChange = vi.fn();
			const { screen, slots, joined } = await inForm({
				nativeForm: { "data-testid": "form" },
				name: "otp",
				defaultValue: "12",
				onValueChange,
			});

			await userEvent.fill(slots.nth(2), "3456");
			await expect.poll(joined).toBe("123456");
			onValueChange.mockClear();

			(screen.getByTestId("form").element() as HTMLFormElement).reset();
			await vi.waitFor(() => expect(joined()).toBe("12"));

			expect(hiddenInput().value).toBe("12");
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});
});
