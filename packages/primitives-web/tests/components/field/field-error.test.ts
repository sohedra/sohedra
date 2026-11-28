// Field.Error: the control's aria-describedby, which errors show for `match`, Form errors and
// client errors, lists, and the enter and exit animations.
import { describe, expect, it } from "vitest";

import { createRenderer, fireEvent, screen, waitFor } from "../../shim/index.js";
import { blur, change, click, focus } from "./field-test-utils.js";
import FieldErrorAnimation from "./fixtures/field-error-animation.svelte";
import FieldFixture from "./fixtures/field-fixture.svelte";
import FieldInSohedraForm from "./fixtures/field-in-sohedra-form.svelte";

describe("<Field.Error />", () => {
	const { render } = createRenderer();

	const textbox = () => screen.getByRole<HTMLInputElement>("textbox");
	const submit = () => click(screen.getByText("submit"));

	it("should set aria-describedby on the control automatically", async () => {
		await render(FieldFixture, {
			root: { invalid: true },
			errors: [{ match: true, text: "Message" }],
		});

		expect(textbox()).toHaveAttribute("aria-describedby", screen.getByText("Message").id);
	});

	it("should show error messages by default", async () => {
		await render(FieldInSohedraForm, {
			control: { required: true },
			errors: [{ text: "Message" }],
		});

		expect(screen.queryByText("Message")).toBe(null);

		const input = textbox();

		focus(input);
		change(input, "a");
		change(input, "");
		blur(input);
		expect(screen.queryByText("Message")).toBe(null);

		submit();
		expect(screen.queryByText("Message")).not.toBe(null);
	});

	describe("prop: match", () => {
		it("should only render when `match` matches constraint validation", async () => {
			await render(FieldInSohedraForm, {
				control: { required: true, minlength: 2 },
				errors: [{ match: "valueMissing", text: "Message" }],
			});

			expect(screen.queryByText("Message")).toBe(null);

			submit();
			expect(screen.queryByText("Message")).not.toBe(null);

			const input = textbox();

			focus(input);
			change(input, "a");
			expect(screen.queryByText("Message")).toBe(null);

			change(input, "");
			expect(screen.queryByText("Message")).not.toBe(null);
		});

		it("should show custom errors", async () => {
			await render(FieldInSohedraForm, {
				root: { validate: () => "error" },
				errors: [{ match: "customError", text: "Message" }],
			});

			const input = textbox();

			focus(input);
			change(input, "a");
			blur(input);
			expect(screen.queryByText("Message")).toBe(null);

			submit();
			expect(screen.queryByText("Message")).not.toBe(null);
		});

		const usernameErrors = (defaultMatch: { match?: false }) => [
			{ testid: "required", match: "valueMissing" as const, text: "Username is required." },
			{
				testid: "too-short",
				match: "tooShort" as const,
				text: "Username must be at least 8 characters.",
			},
			{
				testid: "pattern",
				match: "patternMismatch" as const,
				text: "Username can only include lowercase letters.",
			},
			{ testid: "default-error", ...defaultMatch },
		];

		it("uses `match={false}` as the default slot for Form errors", async () => {
			await render(FieldInSohedraForm, {
				formErrors: { username: "Username is reserved" },
				root: { name: "username" },
				control: { defaultValue: "admin", required: true, minlength: 8, pattern: "[a-z]+" },
				errors: usernameErrors({ match: false }),
			});

			expect(screen.queryByText("Username is required.")).toBe(null);
			expect(screen.queryByText("Username must be at least 8 characters.")).toBe(null);
			expect(screen.queryByText("Username can only include lowercase letters.")).toBe(null);
			expect(screen.getByTestId("default-error")).toHaveTextContent("Username is reserved");
		});

		it("uses an omitted `match` as the default slot for Form errors", async () => {
			await render(FieldInSohedraForm, {
				formErrors: { username: "Username is reserved" },
				root: { name: "username" },
				control: { defaultValue: "admin", required: true, minlength: 8, pattern: "[a-z]+" },
				errors: usernameErrors({}),
			});

			expect(screen.queryByText("Username is required.")).toBe(null);
			expect(screen.queryByText("Username must be at least 8 characters.")).toBe(null);
			expect(screen.queryByText("Username can only include lowercase letters.")).toBe(null);
			expect(screen.getByTestId("default-error")).toHaveTextContent("Username is reserved");
		});

		it("uses the Field.Control name fallback for Form errors", async () => {
			await render(FieldInSohedraForm, {
				formErrors: { email: "Email is already taken" },
				control: { name: "email" },
				errors: [{ testid: "default-error" }],
			});

			const control = textbox();

			expect(control).toHaveAttribute("aria-invalid", "true");
			expect(screen.getByTestId("default-error")).toHaveTextContent("Email is already taken");

			change(control, "next@example.com");

			expect(control).not.toHaveAttribute("aria-invalid");
			expect(screen.queryByTestId("default-error")).toBe(null);
		});

		it("ignores inherited Form error properties", async () => {
			await render(FieldInSohedraForm, {
				formErrors: {},
				root: { name: "constructor" },
				errors: [{ testid: "default-error" }],
			});

			expect(textbox()).not.toHaveAttribute("aria-invalid");
			expect(screen.queryByTestId("default-error")).toBe(null);
		});

		it("renders Form error arrays as a list", async () => {
			await render(FieldInSohedraForm, {
				formErrors: { username: ["Username is reserved", "Username is too short"] },
				root: { name: "username" },
				control: { defaultValue: "admin" },
				errors: [{ testid: "default-error" }],
			});

			const list = screen.getByTestId("default-error").querySelector("ul");
			expect(list).not.toBe(null);
			expect(list?.querySelectorAll("li")).toHaveLength(2);
			expect(screen.getByText("Username is reserved")).not.toBe(null);
			expect(screen.getByText("Username is too short")).not.toBe(null);
		});

		it("renders single-item Form error arrays as text", async () => {
			await render(FieldInSohedraForm, {
				formErrors: { username: ["Username is reserved"] },
				root: { name: "username" },
				control: { defaultValue: "admin" },
				errors: [{ testid: "default-error" }],
			});

			expect(screen.getByTestId("default-error").querySelector("ul")).toBe(null);
			expect(screen.getByTestId("default-error")).toHaveTextContent("Username is reserved");
		});

		it("renders client validation error arrays as a list", async () => {
			await render(FieldInSohedraForm, {
				root: { validate: () => ["First error", "Second error"] },
				errors: [{ testid: "default-error" }],
			});

			submit();

			const list = screen.getByTestId("default-error").querySelector("ul");
			expect(list).not.toBe(null);
			expect(list?.querySelectorAll("li")).toHaveLength(2);
			expect(screen.getByText("First error")).not.toBe(null);
			expect(screen.getByText("Second error")).not.toBe(null);
		});

		it("does not register an empty error id", async () => {
			await render(FieldFixture, {
				root: { invalid: true },
				control: { "aria-describedby": "external-description" },
				errors: [{ text: "Message", props: { id: "" } }],
			});

			expect(textbox()).toHaveAttribute("aria-describedby", "external-description");
		});

		it("ignores empty Form error arrays", async () => {
			await render(FieldInSohedraForm, {
				formErrors: { username: [] },
				root: { name: "username" },
				control: { defaultValue: "admin" },
				errors: [{ testid: "default-error" }],
			});

			expect(screen.queryByTestId("default-error")).toBe(null);
			expect(textbox()).not.toHaveAttribute("aria-invalid");
		});

		it("uses `match={false}` as the default slot for client validation errors", async () => {
			await render(FieldInSohedraForm, {
				control: { required: true },
				errors: [{ testid: "default-error", match: false }],
			});

			expect(screen.queryByTestId("default-error")).toBe(null);

			submit();

			expect(screen.getByTestId("default-error")).not.toBe(null);
		});

		it("uses the client validation path for specific matches when Form errors are present", async () => {
			await render(FieldInSohedraForm, {
				formErrors: { username: "Username is reserved" },
				root: { name: "username", validate: () => "Client validation error" },
				errors: [{ testid: "custom-error", match: "customError" }, { testid: "default-error" }],
			});

			submit();

			expect(screen.getByTestId("custom-error")).toHaveTextContent("Client validation error");
			expect(screen.getByTestId("custom-error")).not.toHaveTextContent("Username is reserved");
			expect(screen.getByTestId("default-error")).toHaveTextContent("Username is reserved");
		});

		it("always renders the error message when `match` is true", async () => {
			await render(FieldFixture, {
				control: { required: true },
				errors: [{ match: true, text: "Message" }],
			});

			expect(screen.queryByText("Message")).not.toBe(null);
		});
	});

	// `SOHEDRA_ANIMATIONS_DISABLED` is restored after each test (tests/setup-reset.ts).
	describe("animations", () => {
		it("triggers enter animation via data-starting-style when mounting", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			let transitionFinished = false;
			function notifyTransitionFinished() {
				transitionFinished = true;
			}

			const css = `
        .animation-test-error {
          transition: opacity 1ms;
        }

        .animation-test-error[data-starting-style],
        .animation-test-error[data-ending-style] {
          opacity: 0;
        }
      `;

			const { user } = await render(FieldErrorAnimation, {
				css,
				ontransitionend: notifyTransitionFinished,
			});
			expect(screen.queryByTestId("error")).toBe(null);

			await user.click(screen.getByText("Show"));

			await waitFor(() => {
				expect(transitionFinished).toBe(true);
			});

			expect(screen.getByTestId("error")).not.toBe(null);
		});

		it("applies data-ending-style before unmount", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const css = `
        @keyframes test-anim {
          to {
            opacity: 0;
          }
        }

        .animation-test-error[data-ending-style] {
          animation: test-anim 1ms;
        }
      `;

			await render(FieldErrorAnimation, { css, initial: true });
			expect(screen.getByTestId("error")).not.toBe(null);

			// `user.click` can yield a frame, which is long enough for the 1ms animation to finish.
			fireEvent.click(screen.getByText("Hide"));

			expect(screen.getByTestId("error")).toHaveAttribute("data-ending-style");

			await waitFor(() => {
				expect(screen.queryByTestId("error")).toBe(null);
			});
		});
	});
});
