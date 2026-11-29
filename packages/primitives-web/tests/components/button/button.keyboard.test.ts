// Button rendered as another element (`nativeButton={false}`): the button semantics it gets, and
// the clicks Enter and Space make on it, as a link and as a span.
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ButtonDemo from "./fixtures/button-demo.svelte";

describe("Button", () => {
	describe("prop: nativeButton", () => {
		afterEach(() => {
			history.replaceState(null, "", window.location.pathname + window.location.search);
		});

		it("custom link element: Space activates the link without scrolling the page", async () => {
			const handleClick = vi.fn();
			const screen = await render(ButtonDemo, {
				nativeButton: false,
				as: "a",
				elementProps: { href: "#target" },
				onclick: handleClick,
				label: "Go",
			});
			const link = screen.getByRole("button", { name: "Go" });
			expect(link.element().tagName).toBe("A");

			await userEvent.keyboard("[Tab]");
			await expect.element(link).toHaveFocus();

			// A synthetic keydown: only its return value shows the page scroll was prevented.
			expect(dispatch(link, "keydown", { key: " " })).toBe(false);
			dispatch(link, "keyup", { key: " " });

			expect(handleClick).toHaveBeenCalledTimes(1);
			await expect.poll(() => window.location.hash).toBe("#target");
		});

		it("custom element: applies button semantics and dispatches real clicks from keyboard activation", async () => {
			const handleClick = vi.fn();
			const handleRenderClick = vi.fn();
			const handleCaptureClick = vi.fn();
			const handleAncestorClick = vi.fn();
			const screen = await render(ButtonDemo, {
				nativeButton: false,
				as: "span",
				elementProps: { onclick: handleRenderClick, onclickcapture: handleCaptureClick },
				onclick: handleClick,
				onAncestorClick: handleAncestorClick,
				label: "Save",
			});
			const button = screen.getByRole("button", { name: "Save" });

			expect(button.element().tagName).toBe("SPAN");
			await expect.element(button).toHaveAttribute("role", "button");
			await expect.element(button).toHaveAttribute("tabindex", "0");

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			await userEvent.keyboard("[Enter]");
			await userEvent.keyboard("[Space]");

			expect(handleCaptureClick).toHaveBeenCalledTimes(2);
			expect(handleRenderClick).toHaveBeenCalledTimes(2);
			expect(handleClick).toHaveBeenCalledTimes(2);
			expect(handleAncestorClick).toHaveBeenCalledTimes(2);
		});

		it("custom element: keyboard activation clicks carry modifier key state", async () => {
			const handleClick = vi.fn();
			const screen = await render(ButtonDemo, {
				nativeButton: false,
				as: "span",
				onclick: handleClick,
				label: "Save",
			});
			const button = screen.getByRole("button", { name: "Save" });

			await userEvent.keyboard("[Tab]");
			await expect.element(button).toHaveFocus();

			await userEvent.keyboard("{Shift>}[Enter]{/Shift}");

			expect(handleClick).toHaveBeenCalledTimes(1);
			expect(handleClick.mock.calls[0]![0].shiftKey).toBe(true);
		});
	});
});
