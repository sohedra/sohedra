// PasswordField.Root in a form: a reset restores the initial visibility and a submit hides the
// password, whichever form owns the input, where it renders, and what else the form's handlers do.
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";
import PasswordFieldNativeForm from "./fixtures/password-field-native-form.svelte";
import PasswordFieldRender from "./fixtures/password-field-render.svelte";
import PasswordFieldTwoForms from "./fixtures/password-field-two-forms.svelte";

/**
 * A `submit` or `reset` event as a form sends it, which doesn't leave a shadow root: what the
 * originals' `fireEvent` dispatched, without the browser's own submission or reset.
 */
function formEvent(form: Element, type: "submit" | "reset"): void {
	const init = { bubbles: true, cancelable: true };
	dispatch(form, type === "submit" ? new SubmitEvent(type, init) : new Event(type, init));
}

/** The one form in `root`. */
function formIn(root: ParentNode): HTMLFormElement {
	const form = root.querySelector("form");
	if (!form) {
		throw new Error("no form");
	}
	return form;
}

describe("PasswordField.Root", () => {
	describe("in a form, on reset", () => {
		it.each([
			{ name: "hidden", defaultRevealed: false, initialType: "password", toggledType: "text" },
			{ name: "revealed", defaultRevealed: true, initialType: "text", toggledType: "password" },
		])(
			"restores the initial visibility when it started $name",
			async ({ defaultRevealed, initialType, toggledType }) => {
				const onRevealedChange = vi.fn();
				const screen = await render(PasswordFieldNativeForm, { defaultRevealed, onRevealedChange });
				const input = screen.getByRole("textbox", { name: "Password" });
				await userEvent.click(screen.getByRole("button", { name: "Show password" }));
				await expect.element(input).toHaveAttribute("type", toggledType);

				formEvent(formIn(screen.container), "reset");

				await expect.element(input).toHaveAttribute("type", initialType);
				expect(onRevealedChange).toHaveBeenCalledTimes(2);
				expect(onRevealedChange.mock.lastCall?.[0]).toBe(defaultRevealed);
				expect(onRevealedChange.mock.lastCall?.[1].reason).toBe("form-reset");
			},
		);

		it("keeps the visibility when the form-reset change is canceled", async () => {
			const screen = await render(PasswordFieldNativeForm, {
				onRevealedChange: (_revealed, details) => {
					if (details.reason === "form-reset") {
						details.cancel();
					}
				},
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(formIn(screen.container), "reset");

			await expect.element(input).toHaveAttribute("type", "text");
		});

		it.each([
			{ name: "prevents it", onReset: (event: Event) => event.preventDefault(), keepsValue: true },
			{ name: "stops it", onReset: (event: Event) => event.stopPropagation(), keepsValue: false },
		])(
			"restores the visibility when the form's reset handler $name, which affects only the native reset",
			async ({ onReset, keepsValue }) => {
				const onRevealedChange = vi.fn();
				const screen = await render(PasswordFieldNativeForm, {
					onReset,
					onRevealedChange,
					input: { defaultValue: "hunter" },
				});
				const input = screen.getByRole("textbox", { name: "Password" });
				await userEvent.click(screen.getByRole("button", { name: "Show password" }));
				// Typed after the text, where the originals' user event put the caret.
				const element = screen.container.querySelector("input")!;
				element.focus();
				element.setSelectionRange(element.value.length, element.value.length);
				await userEvent.keyboard("2");
				await expect.element(input).toHaveAttribute("type", "text");

				// The browser's own reset, which a dispatched event doesn't run.
				formIn(screen.container).reset();

				await expect.element(input).toHaveValue(keepsValue ? "hunter2" : "hunter");
				await expect.element(input).toHaveAttribute("type", "password");
				expect(onRevealedChange.mock.lastCall?.[1].reason).toBe("form-reset");
			},
		);

		it("resets a visibility the app holds through onRevealedChange", async () => {
			const screen = await render(PasswordFieldNativeForm, { controlled: {} });
			const input = screen.getByRole("textbox", { name: "Password" });
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(formIn(screen.container), "reset");

			await expect.element(input).toHaveAttribute("type", "password");
		});

		it("reports nothing when the visibility the field holds itself wouldn't change", async () => {
			const onRevealedChange = vi.fn();
			const screen = await render(PasswordFieldNativeForm, { onRevealedChange });
			await expect.element(screen.getByRole("textbox", { name: "Password" })).toBeInTheDocument();

			formEvent(formIn(screen.container), "reset");

			expect(onRevealedChange).not.toHaveBeenCalled();
		});
	});

	describe("in a form, on submit", () => {
		it("hides a revealed password and reports why", async () => {
			const onRevealedChange = vi.fn();
			const screen = await render(PasswordFieldNativeForm, {
				defaultRevealed: true,
				onRevealedChange,
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(formIn(screen.container), "submit");

			await expect.element(input).toHaveAttribute("type", "password");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-pressed", "false");
			expect(onRevealedChange).toHaveBeenCalledTimes(1);
			expect(onRevealedChange.mock.lastCall?.[0]).toBe(false);
			expect(onRevealedChange.mock.lastCall?.[1].reason).toBe("form-submit");
		});

		it("keeps the password revealed when the form-submit change is canceled", async () => {
			const screen = await render(PasswordFieldNativeForm, {
				defaultRevealed: true,
				onRevealedChange: (_revealed, details) => {
					if (details.reason === "form-submit") {
						details.cancel();
					}
				},
			});
			const input = screen.getByRole("textbox", { name: "Password" });

			formEvent(formIn(screen.container), "submit");

			await expect.element(input).toHaveAttribute("type", "text");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-pressed", "true");
		});

		it("hides the password even when the form's submit handler stops the event", async () => {
			const screen = await render(PasswordFieldNativeForm, {
				defaultRevealed: true,
				onSubmit: (event) => event.stopPropagation(),
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(formIn(screen.container), "submit");

			await expect.element(input).toHaveAttribute("type", "password");
		});

		it("applies a submit after a toggle in the same click", async () => {
			const changes: string[] = [];
			const screen = await render(PasswordFieldNativeForm, {
				submitOnTogglePress: true,
				onRevealedChange: (revealed, details) => changes.push(`${revealed} ${details.reason}`),
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("type", "password");

			await userEvent.click(screen.getByRole("button", { name: "Show password" }));

			await expect.poll(() => changes).toEqual(["true none", "false form-submit"]);
			await expect.element(input).toHaveAttribute("type", "password");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-pressed", "false");
		});
	});

	describe("an input that mounts later", () => {
		it("hides on submit and restores on reset for an input mounted after the Root", async () => {
			const screen = await render(PasswordFieldNativeForm, { showInput: false });
			await screen.rerender({ showInput: true });
			const input = screen.getByRole("textbox", { name: "Password" });
			const toggle = screen.getByRole("button", { name: "Show password" });
			await userEvent.click(toggle);
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(formIn(screen.container), "submit");
			await expect.element(input).toHaveAttribute("type", "password");
			await expect.element(toggle).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(toggle);
			await expect.element(input).toHaveAttribute("type", "text");
			formEvent(formIn(screen.container), "reset");
			await expect.element(input).toHaveAttribute("type", "password");
		});

		it("hides on submit and restores on reset when its container moves into the form after it mounts", async () => {
			const form = document.body.appendChild(document.createElement("form"));
			form.addEventListener("submit", (event) => event.preventDefault());
			onTestFinished(() => form.remove());
			// The field renders into a container outside the document, which moves into the form once
			// the input has attached, as a portal's container can.
			const container = document.createElement("div");
			// Mounted by Svelte: the test renderer can't render outside the document.
			const app = mount(PasswordFieldDemo, { target: container });
			onTestFinished(() => void unmount(app));
			flushSync();
			form.append(container);
			const input = page.elementLocator(container.querySelector("input")!);
			const toggle = page.elementLocator(container.querySelector("button")!);
			await userEvent.click(toggle);
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(form, "submit");
			await expect.element(input).toHaveAttribute("type", "password");

			await userEvent.click(toggle);
			await expect.element(input).toHaveAttribute("type", "text");
			formEvent(form, "reset");
			await expect.element(input).toHaveAttribute("type", "password");
		});
	});

	describe("several changes in one handler", () => {
		it.each([
			{ name: "hides the password", cancelSubmit: false, type: "password" },
			{
				name: "keeps the restored visibility when the submit is canceled",
				cancelSubmit: true,
				type: "text",
			},
		])("applies a reset and then a submit in order, and $name", async ({ cancelSubmit, type }) => {
			const changes: string[] = [];
			const screen = await render(PasswordFieldNativeForm, {
				defaultRevealed: true,
				onRevealedChange: (revealed, details) => {
					changes.push(`${revealed} ${details.reason}`);
					if (cancelSubmit && details.reason === "form-submit") {
						details.cancel();
					}
				},
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			// Hidden, so the reset reveals the password again before the submit.
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			await expect.element(input).toHaveAttribute("type", "password");

			const form = formIn(screen.container);
			form.reset();
			form.requestSubmit();

			await expect
				.poll(() => changes)
				.toEqual(["false none", "true form-reset", "false form-submit"]);
			await expect.element(input).toHaveAttribute("type", type);
		});
	});

	describe("with a visibility the app holds", () => {
		it("reports a submit and a reset even when the visibility already matches", async () => {
			const onRevealedChange = vi.fn();
			const screen = await render(PasswordFieldNativeForm, {
				controlled: { declines: "all", onRevealedChange },
			});
			await expect.element(screen.getByRole("textbox", { name: "Password" })).toBeInTheDocument();
			expect(onRevealedChange).not.toHaveBeenCalled();

			formEvent(formIn(screen.container), "submit");
			formEvent(formIn(screen.container), "reset");

			expect(
				onRevealedChange.mock.calls.map(([revealed, details]) => [revealed, details.reason]),
			).toEqual([
				[false, "form-submit"],
				[false, "form-reset"],
			]);
		});

		it("reports a submit after a reset it ignored in the same handler", async () => {
			const changes: string[] = [];
			const screen = await render(PasswordFieldNativeForm, {
				controlled: {
					declines: ["form-reset"],
					onRevealedChange: (revealed, details) => changes.push(`${revealed} ${details.reason}`),
				},
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			await expect.element(input).toHaveAttribute("type", "text");

			const form = formIn(screen.container);
			form.reset();
			form.requestSubmit();

			await expect
				.poll(() => changes)
				.toEqual(["true none", "false form-reset", "false form-submit"]);
			await expect.element(input).toHaveAttribute("type", "password");
		});

		it("reports a submit while the app hasn't applied a reveal it was asked for", async () => {
			const changes: string[] = [];
			const screen = await render(PasswordFieldNativeForm, {
				controlled: {
					defersToggle: true,
					onRevealedChange: (revealed, details) => changes.push(`${revealed} ${details.reason}`),
				},
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			await expect
				.element(screen.getByRole("button", { name: "Apply reveal" }))
				.toBeInTheDocument();
			await expect.element(input).toHaveAttribute("type", "password");

			formEvent(formIn(screen.container), "submit");

			expect(changes).toEqual(["true none", "false form-submit"]);
		});
	});

	describe("an input a render snippet mounts later", () => {
		it("hides on submit and restores on reset", async () => {
			const screen = await render(PasswordFieldRender, { mode: "deferred", form: {} });
			await userEvent.click(screen.getByRole("button", { name: "Show input" }));
			const input = screen.getByRole("textbox");
			const toggle = screen.getByRole("button", { name: "Show password" });
			await userEvent.click(toggle);
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(formIn(screen.container), "submit");
			await expect.element(input).toHaveAttribute("type", "password");
			await expect.element(toggle).toHaveAttribute("aria-pressed", "false");

			await userEvent.click(toggle);
			await expect.element(input).toHaveAttribute("type", "text");
			formEvent(formIn(screen.container), "reset");
			await expect.element(input).toHaveAttribute("type", "password");
		});
	});

	describe("the input's form owner", () => {
		it("follows the input's `form` attribute when it changes, for a reset", async () => {
			const screen = await render(PasswordFieldTwoForms, { form: "a" });
			const input = screen.getByRole("textbox", { name: "Password" });
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			await screen.rerender({ form: "b" });
			await expect.element(input).toHaveAttribute("form", "b");

			formEvent(document.getElementById("a")!, "reset");
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(document.getElementById("b")!, "reset");
			await expect.element(input).toHaveAttribute("type", "password");
		});

		it("follows the input's `form` attribute when it changes, for a submit", async () => {
			const screen = await render(PasswordFieldTwoForms, { form: "a", defaultRevealed: true });
			const input = screen.getByRole("textbox", { name: "Password" });
			await screen.rerender({ form: "b" });

			formEvent(document.getElementById("a")!, "submit");
			await expect.element(input).toHaveAttribute("type", "text");

			formEvent(document.getElementById("b")!, "submit");
			await expect.element(input).toHaveAttribute("type", "password");
		});

		it("follows a form that mounts after the field", async () => {
			const screen = await render(PasswordFieldTwoForms, { form: "late", lateForm: false });
			const input = screen.getByRole("textbox", { name: "Password" });
			await userEvent.click(screen.getByRole("button", { name: "Show password" }));
			await expect.element(input).toHaveAttribute("type", "text");

			await screen.rerender({ lateForm: true });
			const late = document.getElementById("late");
			expect(late).not.toBe(null);

			formEvent(late!, "reset");

			await expect.element(input).toHaveAttribute("type", "password");
		});
	});

	describe("in a shadow root", () => {
		/** An open shadow root in the document, removed when the test ends. */
		function shadowContainer(): HTMLElement {
			const host = document.body.appendChild(document.createElement("div"));
			onTestFinished(() => host.remove());
			const shadowRoot = host.attachShadow({ mode: "open" });
			return shadowRoot.appendChild(document.createElement("div"));
		}

		it("restores the visibility on reset when the form and the input render there", async () => {
			const container = shadowContainer();
			await render(PasswordFieldNativeForm, { target: container });
			const input = container.querySelector("input")!;
			// A locator can't reach into a shadow root here, so the toggle is pressed by script.
			dispatch(container.querySelector("button")!, "click");
			await expect.poll(() => input.type).toBe("text");

			formEvent(formIn(container), "reset");

			await expect.poll(() => input.type).toBe("password");
		});

		it("hides the password on submit when the form and the input render there", async () => {
			const container = shadowContainer();
			await render(PasswordFieldNativeForm, {
				target: container,
				props: { defaultRevealed: true },
			});
			const input = container.querySelector("input")!;
			await expect.poll(() => input.type).toBe("text");

			formEvent(formIn(container), "submit");

			await expect.poll(() => input.type).toBe("password");
		});
	});
});
