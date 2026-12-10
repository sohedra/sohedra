// What `useButton` does that no part's own test shows: Enter from inside a shadow root, a focusable
// disabled button, a handler that cancels the press, and composite buttons (a Toolbar.Button, a
// Tabs.Tab and a part it renders, a Menu.Trigger too), which Space presses on keydown.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import ButtonDemo from "../../components/button/fixtures/button-demo.svelte";
import { dispatch } from "../../kit/kit-events.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import ButtonComposite from "./fixtures/button-composite.svelte";

type PreventableEvent = Event & { preventSohedraHandler: () => void };

describe("useButton", () => {
	describe("non-native button", () => {
		describe("keyboard interactions", () => {
			it("can be activated with Enter when the keyboard event originates inside a shadow root", async () => {
				const clickSpy = vi.fn();
				const screen = await render(ButtonDemo, {
					nativeButton: false,
					as: "span",
					onclick: clickSpy,
				});
				const host = screen.getByRole("button").element() as HTMLElement;
				const shadowRoot = host.attachShadow({ mode: "open" });
				const created = document.createElement("span");
				created.tabIndex = 0;
				shadowRoot.appendChild(created);
				const inner = host.shadowRoot?.querySelector("span");

				expect(inner).toBeTruthy();

				inner!.focus();
				// A synthetic keydown: a real key at an element in a shadow root reaches the host
				// retargeted, which is the case this guards.
				dispatch(inner!, "keydown", { key: "Enter" });

				expect(clickSpy).toHaveBeenCalledTimes(1);
			});
		});
	});

	describe("param: focusableWhenDisabled", () => {
		it("prevents interactions except focus and blur", async () => {
			const handleClick = vi.fn();
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();
			const handleFocus = vi.fn();
			const handleBlur = vi.fn();
			const screen = await render(ButtonDemo, {
				nativeButton: false,
				as: "span",
				label: "Save",
				disabled: true,
				focusableWhenDisabled: true,
				onclick: handleClick,
				onkeydown: handleKeyDown,
				onkeyup: handleKeyUp,
				onfocus: handleFocus,
				onblur: handleBlur,
			});
			const button = screen.getByRole("button");
			expect(document.activeElement).not.toBe(button.element());

			expect(handleFocus).toHaveBeenCalledTimes(0);
			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();
			expect(handleFocus).toHaveBeenCalledTimes(1);

			await userEvent.keyboard("[Enter]");
			expect(handleKeyDown).toHaveBeenCalledTimes(0);
			expect(handleClick).toHaveBeenCalledTimes(0);

			await userEvent.keyboard("[Space]");
			expect(handleKeyUp).toHaveBeenCalledTimes(0);
			expect(handleClick).toHaveBeenCalledTimes(0);

			// `force`: a real pointer presses the disabled button instead of waiting for it.
			await userEvent.click(button, { force: true });
			expect(handleKeyDown).toHaveBeenCalledTimes(0);
			expect(handleKeyUp).toHaveBeenCalledTimes(0);
			expect(handleClick).toHaveBeenCalledTimes(0);

			expect(handleBlur).toHaveBeenCalledTimes(0);
			await userEvent.keyboard("[Tab]");
			expect(handleBlur).toHaveBeenCalledTimes(1);
			expect(document.activeElement).not.toBe(button.element());
		});
	});

	describe("event handlers", () => {
		it("does not click non-composite buttons when keydown/keyup calls preventSohedraHandler", async () => {
			const handleClick = vi.fn();
			const preventSohedraHandler = (event: PreventableEvent) => event.preventSohedraHandler();
			const screen = await render(ButtonDemo, {
				nativeButton: false,
				as: "span",
				label: "Save",
				onkeydown: preventSohedraHandler,
				onkeyup: preventSohedraHandler,
				onclick: handleClick,
			});
			const button = screen.getByRole("button");

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			// Enter activates on keydown; the consumer prevents it.
			await userEvent.keyboard("[Enter]");
			expect(handleClick).toHaveBeenCalledTimes(0);

			// Space activates on keyup; the consumer prevents it.
			await userEvent.keyboard("[Space]");
			expect(handleClick).toHaveBeenCalledTimes(0);
		});

		it("key: Space does not click non-native buttons when keyup calls preventDefault", async () => {
			const handleClick = vi.fn();
			const screen = await render(ButtonDemo, {
				nativeButton: false,
				as: "span",
				label: "Save",
				onkeyup: (event: KeyboardEvent) => event.preventDefault(),
				onclick: handleClick,
			});
			const button = screen.getByRole("button");

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			// Match native buttons: preventing the keyup's default cancels Space activation.
			await userEvent.keyboard("[Space]");
			expect(handleClick).toHaveBeenCalledTimes(0);
		});
	});

	describe("composite buttons", () => {
		it("key: Space fires keydown then click on composite buttons", async () => {
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();
			const handleClick = vi.fn();
			const screen = await render(ButtonComposite, {
				scenario: "span",
				buttonProps: {
					onkeydown: handleKeyDown,
					onkeyup: handleKeyUp,
					onclick: handleClick,
				},
			});
			const button = screen.getByRole("button");

			// Focused by script: a Tab's keyup would reach the button.
			focusVisibly(button.element());
			await expect.element(button).toHaveFocus();

			await userEvent.keyboard("[Space>]");
			expect(handleKeyDown).toHaveBeenCalledTimes(1);
			expect(handleClick).toHaveBeenCalledTimes(1);

			await userEvent.keyboard("[/Space]");
			expect(handleKeyUp).toHaveBeenCalledTimes(1);
			expect(handleClick).toHaveBeenCalledTimes(1);
		});

		it("key: Space fires keydown then click when in composite root context", async () => {
			const handleKeyDown = vi.fn();
			const handleKeyUp = vi.fn();
			const handleClick = vi.fn();
			const screen = await render(ButtonComposite, {
				scenario: "tab",
				buttonProps: {
					onkeydown: handleKeyDown,
					onkeyup: handleKeyUp,
					onclick: handleClick,
				},
			});
			const button = screen.getByRole("tab");

			// Focused by script: a Tab's keyup would reach the button.
			focusVisibly(button.element());
			await expect.element(button).toHaveFocus();

			await userEvent.keyboard("[Space>]");
			expect(handleKeyDown).toHaveBeenCalledTimes(1);
			expect(handleClick).toHaveBeenCalledTimes(1);

			await userEvent.keyboard("[/Space]");
			expect(handleKeyUp).toHaveBeenCalledTimes(1);
			expect(handleClick).toHaveBeenCalledTimes(1);
		});

		it("clicks composite switches when Space is prevented", async () => {
			const handleClick = vi.fn();
			const screen = await render(ButtonComposite, {
				scenario: "switch",
				buttonProps: {
					role: "switch",
					onkeydown: (event: KeyboardEvent) => event.preventDefault(),
					onclick: handleClick,
				},
			});

			await userEvent.keyboard("[Tab]");
			await expect.element(screen.getByRole("switch")).toHaveFocus();

			await userEvent.keyboard("[Space>]");
			expect(handleClick).toHaveBeenCalledTimes(1);
		});

		it.each([{ inner: "switch" as const }, { inner: "checkbox" as const }])(
			"fires a single click for nested non-native composite buttons ($inner)",
			async ({ inner }) => {
				const handleClick = vi.fn();
				const screen = await render(ButtonComposite, {
					scenario: inner,
					buttonProps: { onclick: handleClick },
				});

				await userEvent.keyboard("[Tab]");
				await expect.element(screen.getByRole("button")).toHaveFocus();

				await userEvent.keyboard("[Space]");
				expect(handleClick).toHaveBeenCalledTimes(1);
				await userEvent.keyboard("[Enter]");
				expect(handleClick).toHaveBeenCalledTimes(2);
			},
		);

		it.each([{ inner: "menu" as const }])(
			"fires a single click for nested non-native composite buttons ($inner)",
			async ({ inner }) => {
				const handleClick = vi.fn();
				const screen = await render(ButtonComposite, {
					scenario: inner,
					buttonProps: { onclick: handleClick },
				});
				const button = screen.getByRole("button");

				await userEvent.keyboard("[Tab]");
				await expect.element(button).toHaveFocus();

				await userEvent.keyboard("[Space]");
				expect(handleClick).toHaveBeenCalledTimes(1);
				// The opened menu took focus: Escape closes it and returns focus to the button.
				await userEvent.keyboard("[Escape]");
				await expect.element(button).toHaveFocus();
				await userEvent.keyboard("[Enter]");
				expect(handleClick).toHaveBeenCalledTimes(2);
			},
		);

		it.each([
			{ type: "submit" as const, name: "Submit" },
			{ type: "reset" as const, name: "Reset" },
		])(
			"key: Space preserves native $type semantics on composite buttons",
			async ({ type, name }) => {
				const handle = vi.fn((event: Event) => event.preventDefault());
				const screen = await render(ButtonComposite, {
					scenario: type,
					...(type === "submit" ? { onSubmit: handle } : { onReset: handle }),
				});

				await userEvent.keyboard("[Tab]");
				await expect.element(screen.getByRole("button", { name })).toHaveFocus();

				await userEvent.keyboard("[Space>]");
				expect(handle).toHaveBeenCalledTimes(1);
				await userEvent.keyboard("[/Space]");
				expect(handle).toHaveBeenCalledTimes(1);
			},
		);

		it("does not click composite buttons when keydown calls preventSohedraHandler", async () => {
			const handleClick = vi.fn();
			const screen = await render(ButtonComposite, {
				scenario: "span",
				buttonProps: {
					onkeydown: (event: PreventableEvent) => event.preventSohedraHandler(),
					onclick: handleClick,
				},
			});

			await userEvent.keyboard("[Tab]");
			await expect.element(screen.getByRole("button")).toHaveFocus();

			await userEvent.keyboard("[Space>]");
			expect(handleClick).toHaveBeenCalledTimes(0);
		});
	});
});
