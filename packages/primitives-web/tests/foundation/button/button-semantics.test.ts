// What `useButton` does that no part's own test shows, through a Button rendered as a span: Enter
// from inside a shadow root, a focusable disabled button that only takes focus and blur, and a
// handler that cancels the press (`preventSohedraHandler`, `preventDefault`).
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import ButtonDemo from "../../components/button/fixtures/button-demo.svelte";
import { dispatch } from "../../kit/kit-events.js";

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
});
