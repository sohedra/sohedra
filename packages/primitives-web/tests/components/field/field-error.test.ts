// Field.Error: the control's aria-describedby, which errors show for `match`, the Form's errors
// and the client's, messages given through `errors`, lists of errors, and the enter and exit
// animations.

import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type { FieldErrorProps } from "#lib/components/field/index.js";

import { nextFrame } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldInForm from "./fixtures/field-in-form.svelte";
import FieldLabelRender from "./fixtures/field-label-render.svelte";

/** The demo in a Form, with its control and a submit. */
async function setup(props: ComponentProps<typeof FieldInForm>) {
	const screen = await render(FieldInForm, props);
	return {
		screen,
		control: screen.getByRole("textbox"),
		text: (content: string) => screen.getByText(content).query(),
		submit: () => userEvent.click(screen.getByRole("button", { name: "Submit" })),
	};
}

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

describe("Field.Error", () => {
	it("describes the control, after the description", async () => {
		const screen = await render(FieldDemo, {
			root: { invalid: true },
			errors: [{ match: true, text: "Message" }],
		});
		const message = screen.getByText("Message");
		await expect.element(message).toBeInTheDocument();

		await expect
			.element(screen.getByRole("textbox"))
			.toHaveAttribute(
				"aria-describedby",
				`${screen.getByText("Description").element().id} ${message.element().id}`,
			);
	});

	it("leaves an empty id out of the control's aria-describedby", async () => {
		const screen = await render(FieldDemo, {
			root: { invalid: true },
			control: { "aria-describedby": "external-description" },
			// The description's empty id leaves it out too, so only the control's own id stays.
			description: { id: "" },
			errors: [{ text: "Message", props: { id: "" } }],
		});

		await expect
			.element(screen.getByRole("textbox"))
			.toHaveAttribute("aria-describedby", "external-description");
	});

	it("shows its message once the Form submits, by default", async () => {
		const { control, text, submit } = await setup({
			control: { required: true },
			errors: [{ text: "Message" }],
		});

		expect(text("Message")).toBe(null);

		await userEvent.click(control);
		await userEvent.fill(control, "a");
		await userEvent.clear(control);
		await userEvent.tab();
		expect(text("Message")).toBe(null);

		await submit();
		await expect.poll(() => text("Message")).not.toBe(null);
	});

	describe("match", () => {
		it("shows only while its constraint fails", async () => {
			const { control, text, submit } = await setup({
				control: { required: true, minlength: 2 },
				errors: [{ match: "valueMissing", text: "Message" }],
			});

			expect(text("Message")).toBe(null);

			await submit();
			await expect.poll(() => text("Message")).not.toBe(null);

			await userEvent.fill(control, "a");
			await expect.poll(() => text("Message")).toBe(null);

			await userEvent.clear(control);
			await expect.poll(() => text("Message")).not.toBe(null);
		});

		it("shows for a custom error", async () => {
			const { control, text, submit } = await setup({
				root: { validate: () => "error" },
				errors: [{ match: "customError", text: "Message" }],
			});

			await userEvent.click(control);
			await userEvent.fill(control, "a");
			await userEvent.tab();
			expect(text("Message")).toBe(null);

			await submit();
			await expect.poll(() => text("Message")).not.toBe(null);
		});

		it("always shows when it is true", async () => {
			const screen = await render(FieldDemo, {
				control: { required: true },
				errors: [{ match: true, text: "Message" }],
			});

			await expect.poll(() => screen.getByText("Message").query()).not.toBe(null);
		});
	});

	describe("with the Form's errors", () => {
		it("takes the Form's errors with match={false}, as the default", async () => {
			const { screen, text } = await setup({
				form: { errors: { username: "Username is reserved" } },
				root: { name: "username" },
				control: { defaultValue: "admin", required: true, minlength: 8, pattern: "[a-z]+" },
				errors: usernameErrors({ match: false }),
			});

			await expect
				.element(screen.getByTestId("default-error"))
				.toHaveTextContent("Username is reserved");
			expect(text("Username is required.")).toBe(null);
			expect(text("Username must be at least 8 characters.")).toBe(null);
			expect(text("Username can only include lowercase letters.")).toBe(null);
		});

		it("takes them without match, as the default", async () => {
			const { screen, text } = await setup({
				form: { errors: { username: "Username is reserved" } },
				root: { name: "username" },
				control: { defaultValue: "admin", required: true, minlength: 8, pattern: "[a-z]+" },
				errors: usernameErrors({}),
			});

			await expect
				.element(screen.getByTestId("default-error"))
				.toHaveTextContent("Username is reserved");
			expect(text("Username is required.")).toBe(null);
			expect(text("Username must be at least 8 characters.")).toBe(null);
			expect(text("Username can only include lowercase letters.")).toBe(null);
		});

		it("finds them by the Field.Control name when the Field.Root has none", async () => {
			const { screen, control } = await setup({
				form: { errors: { email: "Email is already taken" } },
				control: { name: "email" },
				errors: [{ testid: "default-error" }],
			});
			const error = screen.getByTestId("default-error");

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			await expect.element(error).toHaveTextContent("Email is already taken");

			await userEvent.fill(control, "next@example.com");

			await expect.element(control).not.toHaveAttribute("aria-invalid");
			expect(error.query()).toBe(null);
		});

		it("ignores properties the errors object inherits", async () => {
			const { screen, control } = await setup({
				form: { errors: {} },
				root: { name: "constructor" },
				errors: [{ testid: "default-error" }],
			});

			await expect.element(control).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("default-error").query()).toBe(null);
		});

		it("shows an array of the Form's errors as a list", async () => {
			const { screen, text } = await setup({
				form: { errors: { username: ["Username is reserved", "Username is too short"] } },
				root: { name: "username" },
				control: { defaultValue: "admin" },
				errors: [{ testid: "default-error" }],
			});
			const error = screen.getByTestId("default-error");
			await expect.element(error).toBeInTheDocument();

			const list = error.element().querySelector("ul");
			expect(list).not.toBe(null);
			expect(list?.querySelectorAll("li")).toHaveLength(2);
			expect(text("Username is reserved")).not.toBe(null);
			expect(text("Username is too short")).not.toBe(null);
		});

		it("shows the same message twice as two list items", async () => {
			const { screen } = await setup({
				form: { errors: { username: ["Username is reserved", "Username is reserved"] } },
				root: { name: "username" },
				control: { defaultValue: "admin" },
				errors: [{ testid: "default-error" }],
			});
			const error = screen.getByTestId("default-error");
			await expect.element(error).toBeInTheDocument();

			expect(error.element().querySelectorAll("li")).toHaveLength(2);
		});

		it("shows an array of one as text", async () => {
			const { screen } = await setup({
				form: { errors: { username: ["Username is reserved"] } },
				root: { name: "username" },
				control: { defaultValue: "admin" },
				errors: [{ testid: "default-error" }],
			});
			const error = screen.getByTestId("default-error");

			await expect.element(error).toHaveTextContent("Username is reserved");
			expect(error.element().querySelector("ul")).toBe(null);
		});

		it("ignores an empty array", async () => {
			const { screen, control } = await setup({
				form: { errors: { username: [] } },
				root: { name: "username" },
				control: { defaultValue: "admin" },
				errors: [{ testid: "default-error" }],
			});

			await expect.element(control).not.toHaveAttribute("aria-invalid");
			expect(screen.getByTestId("default-error").query()).toBe(null);
		});

		it("leaves a specific match to the client's validation", async () => {
			const { screen, submit } = await setup({
				form: { errors: { username: "Username is reserved" } },
				root: { name: "username", validate: () => "Client validation error" },
				errors: [{ testid: "custom-error", match: "customError" }, { testid: "default-error" }],
			});
			const custom = screen.getByTestId("custom-error");

			await submit();

			await expect.element(custom).toHaveTextContent("Client validation error");
			await expect.element(custom).not.toHaveTextContent("Username is reserved");
			await expect
				.element(screen.getByTestId("default-error"))
				.toHaveTextContent("Username is reserved");
		});
	});

	describe("with the client's errors", () => {
		it("takes the client's errors with match={false}, as the default", async () => {
			const { screen, submit } = await setup({
				control: { required: true },
				errors: [{ testid: "default-error", match: false }],
			});
			const error = screen.getByTestId("default-error");

			expect(error.query()).toBe(null);

			await submit();

			await expect.poll(() => error.query()).not.toBe(null);
		});

		it("shows an array of the client's errors as a list", async () => {
			const { screen, text, submit } = await setup({
				root: { validate: () => ["First error", "Second error"] },
				errors: [{ testid: "default-error" }],
			});
			const error = screen.getByTestId("default-error");

			await submit();
			await expect.element(error).toBeInTheDocument();

			const list = error.element().querySelector("ul");
			expect(list).not.toBe(null);
			expect(list?.querySelectorAll("li")).toHaveLength(2);
			expect(text("First error")).not.toBe(null);
			expect(text("Second error")).not.toBe(null);
		});
	});

	// `SOHEDRA_ANIMATIONS_DISABLED` is restored after each test (tests/setup-reset.ts).
	describe("animations", () => {
		const errorWith = (match: boolean, props: Record<string, unknown> = {}) => [
			{ match, text: "Message", props: { class: "animation-test-error", ...props } },
		];

		it("runs its enter animation from data-starting-style when it mounts", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(`
				.animation-test-error {
					transition: opacity 1ms;
				}

				.animation-test-error[data-starting-style],
				.animation-test-error[data-ending-style] {
					opacity: 0;
				}
			`);
			let transitionFinished = false;
			const ontransitionend = () => {
				transitionFinished = true;
			};
			const screen = await render(FieldDemo, { errors: errorWith(false, { ontransitionend }) });
			const error = screen.getByTestId("error");
			expect(error.query()).toBe(null);

			await screen.rerender({ errors: errorWith(true, { ontransitionend }) });

			await expect.poll(() => transitionFinished).toBe(true);
			expect(error.query()).not.toBe(null);
		});

		it("shows data-ending-style before it unmounts", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			// Long enough to be seen running after the update that hides the error.
			injectStyle(`
				@keyframes test-anim {
					to {
						opacity: 0;
					}
				}

				.animation-test-error[data-ending-style] {
					animation: test-anim 200ms;
				}
			`);
			const screen = await render(FieldDemo, { errors: errorWith(true) });
			const error = screen.getByTestId("error");
			expect(error.query()).not.toBe(null);

			await screen.rerender({ errors: errorWith(false) });

			await expect.element(error).toHaveAttribute("data-ending-style");

			await expect.poll(() => error.query()).toBe(null);
		});
	});

	describe("prop: errors", () => {
		/**
		 * Records, for each error element the page gains, whether it had `data-starting-style` when it
		 * was inserted, and whether any error element ever had `data-ending-style`.
		 */
		function watchErrors() {
			const inserted: boolean[] = [];
			let ended = false;
			const observer = new MutationObserver((records) => {
				for (const record of records) {
					for (const node of record.addedNodes) {
						if (!(node instanceof HTMLElement)) {
							continue;
						}
						const errors = node.matches("[data-testid=error]")
							? [node]
							: node.querySelectorAll("[data-testid=error]");
						for (const error of errors) {
							inserted.push(error.hasAttribute("data-starting-style"));
						}
					}
					if (
						record.type === "attributes" &&
						record.attributeName === "data-ending-style" &&
						(record.target as HTMLElement).hasAttribute("data-ending-style")
					) {
						ended = true;
					}
				}
			});
			observer.observe(document.body, {
				subtree: true,
				childList: true,
				attributes: true,
				attributeFilter: ["data-ending-style"],
			});
			return {
				inserted,
				ended: () => ended,
				stop: () => observer.disconnect(),
			};
		}

		const transitionStyle = `
			.errors-test-error {
				transition: opacity 50ms;
			}

			.errors-test-error[data-starting-style],
			.errors-test-error[data-ending-style] {
				opacity: 0;
			}
		`;
		const withErrors = (errors: FieldErrorProps["errors"], props: FieldErrorProps = {}) => ({
			error: { class: "errors-test-error", errors, ...props },
		});

		it("enters from data-starting-style when its first message arrives", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(transitionStyle);
			const screen = await render(FieldDemo, withErrors([]));
			const error = screen.getByTestId("error");
			expect(error.query()).toBe(null);
			const watch = watchErrors();

			await screen.rerender(withErrors([{ message: "Taken" }]));

			await expect.element(error).toHaveTextContent("Taken");
			expect(watch.inserted).toEqual([true]);
			await expect.element(error).not.toHaveAttribute("data-starting-style");
			watch.stop();
		});

		it("keeps its last message under data-ending-style until it unmounts", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(transitionStyle);
			const screen = await render(FieldDemo, withErrors(["Taken"]));
			const error = screen.getByTestId("error");
			await expect.element(error).toHaveTextContent("Taken");
			// A frame styles the message after its callbacks, so it waits two: removed unstyled, the
			// message has no style to transition from and unmounts a frame later, often unseen.
			await nextFrame();
			await nextFrame();

			await screen.rerender(withErrors([]));

			await expect.element(error).toHaveAttribute("data-ending-style");
			await expect.element(error).toHaveTextContent("Taken");
			await expect.poll(() => error.query()).toBe(null);
		});

		it("doesn't enter when it mounts with a message", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(transitionStyle);
			const watch = watchErrors();

			const screen = await render(FieldDemo, withErrors(["Taken"]));

			await expect.element(screen.getByTestId("error")).toHaveTextContent("Taken");
			// The error is seen once inside each inserted ancestor.
			expect(watch.inserted.length).toBeGreaterThan(0);
			expect(watch.inserted).not.toContain(true);
			watch.stop();
		});

		it("changes its text in place when one message replaces another", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(transitionStyle);
			const screen = await render(FieldDemo, withErrors(["Taken"]));
			const error = screen.getByTestId("error");
			await expect.element(error).toHaveTextContent("Taken");
			const element = error.element();
			const watch = watchErrors();

			await screen.rerender(withErrors([{ message: "Too short" }]));

			await expect.element(error).toHaveTextContent("Too short");
			expect(error.element()).toBe(element);
			expect(watch.ended()).toBe(false);
			expect(watch.inserted).toEqual([]);
			watch.stop();
		});

		it("shows several messages as a list, skipping empty ones", async () => {
			const screen = await render(
				FieldDemo,
				withErrors(["Taken", "", undefined, {}, { message: "" }, { message: "Too short" }]),
			);

			const items = screen.getByTestId("error").getByRole("listitem");
			await expect.element(items.nth(0)).toHaveTextContent("Taken");
			await expect.element(items.nth(1)).toHaveTextContent("Too short");
			expect(items.elements()).toHaveLength(2);
		});

		it("shows one non-empty message as text", async () => {
			const screen = await render(FieldDemo, withErrors([undefined, { message: "Taken" }, ""]));

			const error = screen.getByTestId("error");
			await expect.element(error).toHaveTextContent("Taken");
			expect(error.getByRole("list").query()).toBe(null);
		});

		it("describes the control while it shows, and not once it's gone", async () => {
			const screen = await render(FieldDemo, withErrors(["Taken"]));
			const control = screen.getByRole("textbox");
			const errorId = screen.getByTestId("error").element().id;
			await expect
				.element(control)
				.toHaveAttribute(
					"aria-describedby",
					`${screen.getByText("Description").element().id} ${errorId}`,
				);

			await screen.rerender(withErrors([]));

			await expect.poll(() => screen.getByTestId("error").query()).toBe(null);
			await expect
				.element(control)
				.toHaveAttribute("aria-describedby", screen.getByText("Description").element().id);
		});

		it("ignores match while it's given", async () => {
			const screen = await render(FieldDemo, withErrors(["Taken"], { match: "valueMissing" }));
			await expect.element(screen.getByTestId("error")).toHaveTextContent("Taken");

			await screen.rerender(withErrors([], { match: true }));
			await expect.poll(() => screen.getByTestId("error").query()).toBe(null);
		});

		it("shows the given messages instead of the Form's errors", async () => {
			const { screen } = await setup({
				form: { errors: { email: "Server says no" } },
				root: { name: "email" },
				...withErrors([]),
			});
			expect(screen.getByText("Server says no").query()).toBe(null);

			await screen.rerender({
				form: { errors: { email: "Server says no" } },
				root: { name: "email" },
				...withErrors(["Taken"]),
			});
			await expect.element(screen.getByTestId("error")).toHaveTextContent("Taken");
			expect(screen.getByText("Server says no").query()).toBe(null);
		});

		it("hides while the field is disabled", async () => {
			const screen = await render(FieldDemo, {
				root: { disabled: true },
				...withErrors(["Taken"]),
			});

			expect(screen.getByTestId("error").query()).toBe(null);
		});
	});

	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the control is described by when it is %s",
			async (id) => {
				const screen = await render(FieldDemo, {
					root: { invalid: true },
					errors: [{ match: true, text: "Message", props: { id } }],
				});
				const message = screen.getByText("Message");
				await expect.element(message).toBeInTheDocument();

				const errorId = message.element().id;
				expect(errorId).not.toBe("");
				await expect
					.element(screen.getByRole("textbox"))
					.toHaveAttribute(
						"aria-describedby",
						`${screen.getByText("Description").element().id} ${errorId}`,
					);
			},
		);
	});

	describe("prop: render", () => {
		it("describes the control with the id of its render element", async () => {
			const screen = await render(FieldLabelRender, { part: "error", id: "custom" });

			await expect.element(screen.getByText("Message")).toHaveAttribute("id", "custom");
			await expect
				.element(screen.getByRole("textbox"))
				.toHaveAttribute("aria-describedby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			const screen = await render(FieldLabelRender, { part: "error", removeId: true });

			await expect.element(screen.getByText("Message")).not.toHaveAttribute("id");
			await expect.element(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
		});
	});
});
