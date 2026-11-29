// Checkbox.Root in a form: native validation and external errors in Sohedra's Form, the values it
// submits, Enter submitting its form, an external form, and a form reset. The plain-form cases
// every checked control shares run in checkbox.conformance.test.ts.
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import CheckboxEnterForm from "./fixtures/checkbox-enter-form.svelte";
import CheckboxInForm from "./fixtures/checkbox-in-form.svelte";
import CheckboxInSohedraForm from "./fixtures/checkbox-in-sohedra-form.svelte";

/** An `onsubmit` spy that returns the submitted form's entry for `name` (`null` if none). */
function formEntrySpy(name: string) {
	return vi.fn((event: SubmitEvent) =>
		new FormData(event.currentTarget as HTMLFormElement).get(name),
	);
}

describe("Checkbox.Root", () => {
	describe("in a Form", () => {
		it("shows the native validation error on submit", async () => {
			const screen = await render(CheckboxInSohedraForm, {
				root: { name: "test" },
				control: { required: true },
				error: { match: "valueMissing" },
				errorText: "required",
			});

			expect(screen.getByTestId("error").query()).toBe(null);

			await userEvent.click(screen.getByText("Submit"));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("required");
		});

		it("clears the form's error for its field on a change", async () => {
			const screen = await render(CheckboxInSohedraForm, {
				errors: { test: "test" },
				root: { name: "test" },
			});
			const checkbox = screen.getByTestId("checkbox");

			await expect.element(checkbox).toHaveAttribute("aria-invalid", "true");
			await expect.element(screen.getByTestId("error")).toHaveTextContent("test");

			await userEvent.click(checkbox);

			await expect.element(checkbox).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("error").query()).toBe(null);
		});

		it("submits nothing while unchecked and on once checked, as a native checkbox does", async () => {
			const submitSpy = formEntrySpy("test-checkbox");
			const screen = await render(CheckboxInSohedraForm, {
				root: { name: "test-checkbox" },
				onSubmit: submitSpy,
			});
			const checkbox = screen.getByRole("checkbox");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(null);

			await userEvent.click(checkbox);
			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
		});

		it("submits its value once checked", async () => {
			const submitSpy = formEntrySpy("test-checkbox");
			const screen = await render(CheckboxInSohedraForm, {
				root: { name: "test-checkbox" },
				control: { value: "test-value" },
				onSubmit: submitSpy,
			});
			const checkbox = screen.getByRole("checkbox");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(null);

			await userEvent.click(checkbox);
			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("test-value");
		});

		it("submits uncheckedValue while unchecked, and on while checked", async () => {
			const submitSpy = formEntrySpy("test-checkbox");
			const screen = await render(CheckboxInSohedraForm, {
				root: { name: "test-checkbox" },
				control: { uncheckedValue: "off" },
				onSubmit: submitSpy,
			});
			const checkbox = screen.getByRole("checkbox");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("off");

			await userEvent.click(checkbox);
			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("on");

			await userEvent.click(checkbox);
			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(3);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("off");
		});

		it("submits its own uncheckedValue and value", async () => {
			const submitSpy = formEntrySpy("test-checkbox");
			const screen = await render(CheckboxInSohedraForm, {
				root: { name: "test-checkbox" },
				control: { uncheckedValue: "false", value: "true" },
				onSubmit: submitSpy,
			});
			const checkbox = screen.getByRole("checkbox");
			const submitButton = screen.getByRole("button", { name: "Submit" });

			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("false");

			await userEvent.click(checkbox);
			await userEvent.click(submitButton);

			expect(submitSpy.mock.calls.length).toBe(2);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("true");
		});
	});

	// The checked-control suite asserts these in a plain form with Switch's names.
	describe("in a plain form", () => {
		it("submits no uncheckedValue while disabled", async () => {
			const submitSpy = formEntrySpy("test-checkbox");
			const screen = await render(CheckboxInForm, {
				name: "test-checkbox",
				uncheckedValue: "off",
				disabled: true,
				onFormSubmit: submitSpy,
			});

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(null);
		});

		it("submits its value to the form it names with form", async () => {
			const submitSpy = formEntrySpy("test-checkbox");
			const screen = await render(CheckboxInForm, {
				name: "test-checkbox",
				form: "external-form",
				onFormSubmit: submitSpy,
			});

			await userEvent.click(screen.getByRole("checkbox"));
			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("on");
		});

		it("submits uncheckedValue to the form it names with form while unchecked", async () => {
			const submitSpy = formEntrySpy("test-checkbox");
			const screen = await render(CheckboxInForm, {
				name: "test-checkbox",
				form: "external-form",
				uncheckedValue: "off",
				onFormSubmit: submitSpy,
			});

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe("off");
		});
	});

	it("renders the uncheckedValue input only while unchecked", async () => {
		const screen = await render(CheckboxInForm, { name: "terms", uncheckedValue: "off" });
		const uncheckedInput = () => screen.container.querySelector('input[type="hidden"]');

		expect(uncheckedInput()).toHaveAttribute("value", "off");

		await userEvent.click(screen.getByRole("checkbox"));

		await expect.poll(uncheckedInput).toBe(null);
	});

	describe("the Enter key", () => {
		it("submits its form, through the form's submit button, without toggling", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => ({
				value: new FormData(event.currentTarget as HTMLFormElement).get("test-checkbox"),
				submitter: event.submitter,
			}));
			const submitClickSpy = vi.fn();
			const screen = await render(CheckboxEnterForm, {
				onSubmit: submitSpy,
				onSubmitClick: submitClickSpy,
			});
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value.value).toBe(null);
			expect(submitSpy.mock.results.at(-1)?.value.submitter).toBe(
				screen.getByRole("button", { name: "Submit" }).element(),
			);
			expect(submitClickSpy.mock.calls.length).toBe(1);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("submits nothing when the user's keydown handler prevents it", async () => {
			const submitSpy = vi.fn();
			const screen = await render(CheckboxEnterForm, {
				onSubmit: submitSpy,
				onkeydown: (event: KeyboardEvent) => event.preventDefault(),
			});
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(submitSpy.mock.calls.length).toBe(0);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("submits nothing when an ancestor's keydown handler prevents it", async () => {
			const submitSpy = vi.fn();
			const keyDownSpy = vi.fn((event: KeyboardEvent) => {
				const defaultPrevented = event.defaultPrevented;
				event.preventDefault();
				return defaultPrevented;
			});
			const screen = await render(CheckboxEnterForm, {
				onSubmit: submitSpy,
				onFormKeydown: keyDownSpy,
			});
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(keyDownSpy.mock.results.at(-1)?.value).toBe(false);
			expect(submitSpy.mock.calls.length).toBe(0);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("submits its form while read-only", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => event.submitter);
			const screen = await render(CheckboxEnterForm, { onSubmit: submitSpy, readOnly: true });
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(
				screen.getByRole("button", { name: "Submit" }).element(),
			);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("submits its form once when the checkbox is a native button", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => event.submitter);
			const submitClickSpy = vi.fn();
			const screen = await render(CheckboxEnterForm, {
				onSubmit: submitSpy,
				onSubmitClick: submitClickSpy,
				renderButton: true,
				nativeButton: true,
			});
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(
				screen.getByRole("button", { name: "Submit" }).element(),
			);
			expect(submitClickSpy.mock.calls.length).toBe(1);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("submits nothing when the form has no submit button", async () => {
			const submitSpy = vi.fn();
			const screen = await render(CheckboxEnterForm, { onSubmit: submitSpy, buttons: "none" });
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(submitSpy.mock.calls.length).toBe(0);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("submits nothing when the form's default button is disabled", async () => {
			const submitSpy = vi.fn();
			const screen = await render(CheckboxEnterForm, {
				onSubmit: submitSpy,
				buttons: "disabled-first",
			});
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			// The disabled default button is the submitter; clicking it is a no-op rather than falling
			// through to a later submitter.
			expect(submitSpy.mock.calls.length).toBe(0);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});

		it("submits the form it names with form", async () => {
			const submitSpy = vi.fn((event: SubmitEvent) => event.submitter);
			const screen = await render(CheckboxEnterForm, { onSubmit: submitSpy, external: true });
			const checkbox = screen.getByRole("checkbox");

			await userEvent.tab();
			await expect.element(checkbox).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			expect(submitSpy.mock.calls.length).toBe(1);
			expect(submitSpy.mock.results.at(-1)?.value).toBe(screen.getByRole("button").element());
			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("form reset", () => {
		it("goes back to defaultChecked without calling onCheckedChange", async () => {
			const onCheckedChange = vi.fn();
			const screen = await render(CheckboxInForm, { name: "terms", onCheckedChange });
			const checkbox = screen.getByRole("checkbox");

			await userEvent.click(checkbox);
			await expect.element(checkbox).toHaveAttribute("aria-checked", "true");
			expect(onCheckedChange).toHaveBeenCalledTimes(1);

			await userEvent.click(screen.getByRole("button", { name: "Reset" }));

			await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
			expect(onCheckedChange).toHaveBeenCalledTimes(1);
		});

		// `reset` isn't composed: inside a shadow root it never reaches the document.
		it("unchecks the checkbox and its hidden input inside a shadow root", async () => {
			const host = document.body.appendChild(document.createElement("div"));
			const root = host.attachShadow({ mode: "open" });
			const app = mount(CheckboxInForm, {
				target: root.appendChild(document.createElement("div")),
				props: { name: "terms" },
			});
			flushSync();
			try {
				const checkbox = page.elementLocator(root.querySelector('[role="checkbox"]')!);
				const input = root.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
				await userEvent.click(checkbox);
				await expect.element(checkbox).toHaveAttribute("aria-checked", "true");

				await userEvent.click(page.elementLocator(root.querySelector('button[type="reset"]')!));

				await expect.element(checkbox).toHaveAttribute("aria-checked", "false");
				expect(input.checked).toBe(false);
			} finally {
				void unmount(app);
				host.remove();
			}
		});
	});
});
