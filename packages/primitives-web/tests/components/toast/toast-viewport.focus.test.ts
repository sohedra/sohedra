// Toast.Viewport's keyboard focus: F6, Tab and Shift+Tab through its toasts, and where focus goes
// when a toast closes. Time is fake in the cases that close toasts.
import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toast } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { useFakeTime, rest } from "../../kit/kit-time.js";
import ToastDemo from "./fixtures/toast-demo.svelte";

describe("<Toast.Viewport />", () => {
	it("gets focused when F6 is pressed", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();

		await userEvent.click(button);
		await userEvent.keyboard("{F6}");

		expect(page.getByTestId("viewport").element()).toHaveFocus();
	});

	it("focuses first toast upon tab after viewport is focused", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();

		await userEvent.click(button);
		await userEvent.keyboard("{F6}");
		await userEvent.keyboard("{Tab}");

		expect(page.getByTestId("root").element()).toHaveFocus();
	});

	it("returns focus to previous element when pressing shift+Tab on first toast", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();

		await userEvent.click(button);
		// WebKit doesn't focus a clicked button; the focus a click gives elsewhere is set here.
		button.focus();
		await userEvent.keyboard("{F6}");
		await userEvent.tab();
		await userEvent.tab({ shift: true });

		expect(button).toHaveFocus();
	});

	it("returns focus to previous element when pressing shift+Tab on last toast", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();

		await userEvent.click(button);
		await userEvent.click(button);
		// WebKit doesn't focus a clicked button; the focus a click gives elsewhere is set here.
		button.focus();

		await userEvent.keyboard("{F6}");
		await userEvent.tab(); // first toast
		await userEvent.tab(); // first toast close button
		await userEvent.tab(); // first toast action button
		await userEvent.tab(); // last toast
		await userEvent.tab(); // last toast close button
		await userEvent.tab(); // last toast action button
		await userEvent.tab();

		expect(button).toHaveFocus();
	});

	describe("focus management", () => {
		// A real key press makes the keyboard the last input, so programmatic focus shows
		// `:focus-visible` as the F6 these cases stand for would. Not a modifier: WebKit ignores those.
		beforeEach(async () => {
			await userEvent.keyboard("{Escape}");
		});

		useFakeTime();

		it("skips toasts animating out when tabbing into the viewport", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click"); // oldest toast
			dispatch(button, "click"); // newest toast (toasts[0])

			const roots = page.getByTestId("root").elements();
			const newest = roots[0];
			const survivor = roots[1];

			// Close the newest toast. It enters the `ending` state and stays mounted
			// because the exit animation hasn't completed (no clock tick). The close
			// button is `aria-hidden` until expanded, so query it by attribute.
			const newestCloseButton = document.querySelectorAll(
				'[aria-label="close-press"]',
			)[0] as HTMLElement;
			dispatch(newestCloseButton, "click");

			// F6 focuses the viewport and renders the focus guards.
			dispatch(document.activeElement as HTMLElement, "keydown", { key: "F6" });

			const viewport = page.getByTestId("viewport").element();
			const guard = document.querySelector("[data-sohedra-focus-guard]") as HTMLElement;
			dispatch(guard, "focusin", { relatedTarget: viewport });

			expect(survivor).toHaveFocus();
			expect(newest).not.toHaveFocus();
		});

		it("returns focus when no toast can receive focus", async () => {
			await render(ToastDemo, { limit: 0 });

			const button = page.getByRole("button", { name: "add" }).element();
			focusVisibly(button);
			await settle();
			dispatch(button, "click");

			dispatch(button, "keydown", { key: "F6" });

			const viewport = page.getByTestId("viewport").element();
			expect(viewport).toHaveFocus();

			const guard = document.querySelector("[data-sohedra-focus-guard]") as HTMLElement;
			dispatch(guard, "focusin", { relatedTarget: viewport });

			expect(button).toHaveFocus();
		});

		it("returns focus to the trigger when every toast is closed", async () => {
			const manager = Toast.createToastManager();

			await render(ToastDemo, { toastManager: manager, timeout: 0 });

			const button = page.getByRole("button", { name: "add" }).element();
			focusVisibly(button);
			await settle();
			dispatch(button, "click");

			dispatch(button, "keydown", { key: "F6" });
			const viewport = page.getByTestId("viewport").element();
			const guard = document.querySelector("[data-sohedra-focus-guard]") as HTMLElement;
			dispatch(guard, "focusin", { relatedTarget: viewport });

			expect(page.getByTestId("root").element()).toHaveFocus();

			// Closing everything leaves no toast to hand focus to.
			manager.close();
			await settle();

			expect(button).toHaveFocus();
		});

		it("moves focus past toasts animating out when one is closed", async () => {
			const manager = Toast.createToastManager();

			await render(ToastDemo, { toastManager: manager, timeout: 0 });

			const button = page.getByRole("button", { name: "add" }).element();
			focusVisibly(button);
			await settle();

			manager.add({ title: "oldest" });

			await settle();
			manager.add({ id: "middle", title: "middle" });

			await settle();
			manager.add({ id: "newest", title: "newest" });

			await settle();

			const [newest, middle, oldest] = page.getByTestId("root").elements();
			expect(middle).toHaveTextContent("middle");

			dispatch(button, "keydown", { key: "F6" });
			const viewport = page.getByTestId("viewport").element();
			const guard = document.querySelector("[data-sohedra-focus-guard]") as HTMLElement;
			dispatch(guard, "focusin", { relatedTarget: viewport });

			expect(newest).toHaveFocus();

			// Dismissing both in one go leaves the middle toast animating out while
			// the focused toast closes, so focus has to skip over it.
			manager.close("middle");
			manager.close("newest");

			await settle();

			expect(middle).toHaveAttribute("data-ending-style");
			expect(oldest).toHaveFocus();
		});

		it("leaves focus alone when it is outside the viewport", async () => {
			const manager = Toast.createToastManager();

			await render(ToastDemo, { toastManager: manager, timeout: 0 });

			const button = page.getByRole("button", { name: "add" }).element();
			focusVisibly(button);
			await settle();
			dispatch(button, "click");
			dispatch(button, "click");

			// Focus never entered the viewport, so closing a toast must not steal it.
			manager.close();
			await settle();

			expect(button).toHaveFocus();
		});
	});
});

describe("Toast timer close focus", () => {
	useFakeTime();

	async function focusToastThroughF6(count: number) {
		await render(ToastDemo, { timeout: 1000 });
		const button = page.getByRole("button", { name: "add" });
		focusVisibly(button.element());
		for (let i = 0; i < count; i += 1) {
			dispatch(button, "click");
		}
		dispatch(button, "keydown", { key: "F6" });
		await settle();
		const viewport = page.getByTestId("viewport").element();
		const guard = document.querySelector("[data-sohedra-focus-guard]")!;
		dispatch(guard, new FocusEvent("focusin", { bubbles: true, relatedTarget: viewport }));
		await settle();
		return button;
	}

	async function switchWindowAndBack() {
		dispatch(window, "blur");
		dispatch(window, "focus");
		await settle();
	}

	// A real key press makes the keyboard the last input, so programmatic focus is focus-visible.
	it("returns focus when a timer closes the keyboard-focused toast after a window refocus", async () => {
		await userEvent.keyboard("{Escape}");
		const button = await focusToastThroughF6(1);
		expect(page.getByTestId("root").element()).toHaveFocus();

		await switchWindowAndBack();
		await rest(1000);

		expect(page.getByTestId("root").query()).toBeNull();
		expect(button.element()).toHaveFocus();
	});
});
