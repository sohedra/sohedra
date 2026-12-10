// Toast.Viewport's keyboard focus: F6, Tab and Shift+Tab through its toasts, where focus goes when a
// toast closes, and the window's focus pausing the timers. Time is fake in the timed cases.
import { beforeEach, describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toast } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { useFakeTime, rest } from "../../kit/kit-time.js";
import ToastDemo from "./fixtures/toast-demo.svelte";
import ToastOrigin from "./fixtures/toast-origin.svelte";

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

	// A real key press makes the keyboard the last input, so programmatic focus is focus-visible.
	// A touch outside ends the pause that keyboard focus inside holds (a window refocus keeps it).
	it("returns focus when a timer closes the keyboard-focused toast after a touch outside", async () => {
		await userEvent.keyboard("{Escape}");
		const button = await focusToastThroughF6(1);
		expect(page.getByTestId("root").element()).toHaveFocus();

		dispatch(document.body, "pointerdown", { pointerType: "touch" });
		await settle();
		await rest(1000);

		expect(page.getByTestId("root").query()).toBeNull();
		expect(button.element()).toHaveFocus();
	});
});

describe("Toast close focus", () => {
	/** F6 into the viewport, then keyboard focus on the toast `id`. */
	async function focusToast(id: string) {
		await userEvent.keyboard("{F6}");
		await expect.element(page.getByTestId("viewport")).toHaveFocus();
		const toast = page.getByTestId(id).element();
		focusVisibly(toast);
		await expect.element(toast).toHaveFocus();
		return toast;
	}

	it("returns focus to the F6 origin when onClose adds a toast that hasn't mounted yet", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 0, list: "ids" });
		manager.add({
			id: "first",
			title: "first",
			onClose: () => manager.add({ id: "replacement", title: "replacement" }),
		});
		await settle();
		const origin = page.getByRole("button", { name: "origin" });
		origin.element().focus();

		await userEvent.keyboard("{F6}{Tab}");
		await expect.element(page.getByTestId("first")).toHaveFocus();
		await userEvent.keyboard("{Escape}");

		await expect.element(page.getByTestId("replacement")).toBeInTheDocument();
		await expect.element(page.getByTestId("first")).not.toBeInTheDocument();
		await expect.element(origin).toHaveFocus();
	});

	it("moves focus to a shown toast when the next one was limited", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 0, limit: 2, list: "ids" });
		manager.add({ id: "oldest", title: "oldest" });
		manager.add({ id: "middle", title: "middle" });
		manager.add({ id: "newest", title: "newest" });
		await settle();
		await expect.element(page.getByTestId("oldest")).toHaveAttribute("inert");

		const middle = await focusToast("middle");
		await userEvent.keyboard("{Escape}");

		await expect.element(middle).not.toBeInTheDocument();
		await expect.element(page.getByTestId("newest")).toHaveFocus();
	});

	it("moves focus to a toast that stays open when onClose closes another", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 0, list: "ids" });
		manager.add({ id: "oldest", title: "oldest" });
		manager.add({ id: "middle", title: "middle", onClose: () => manager.close("oldest") });
		manager.add({ id: "newest", title: "newest" });
		await settle();
		const oldest = page.getByTestId("oldest").element();

		const middle = await focusToast("middle");
		await userEvent.keyboard("{Escape}");

		await expect.element(middle).not.toBeInTheDocument();
		await expect.element(oldest).not.toBeInTheDocument();
		await expect.element(page.getByTestId("newest")).toHaveFocus();
	});

	it("moves focus to the next toast when the closed toast adds one in onClose", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 0, list: "ids" });
		manager.add({ id: "oldest", title: "oldest" });
		manager.add({
			id: "middle",
			title: "middle",
			onClose: () => manager.add({ id: "added", title: "added" }),
		});
		manager.add({ id: "newest", title: "newest" });
		await settle();

		const middle = await focusToast("middle");
		await userEvent.keyboard("{Escape}");

		await expect.element(middle).not.toBeInTheDocument();
		await expect.element(page.getByTestId("added")).toBeInTheDocument();
		await expect.element(page.getByTestId("oldest")).toHaveFocus();
	});
});

describe("Toast window focus", () => {
	useFakeTime();

	async function renderInPortal() {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, portal: true });
		return manager;
	}

	it("keeps a toast added while the window is blurred paused until the window regains focus", async () => {
		const manager = await renderInPortal();

		dispatch(window, "blur");
		manager.add({ title: "title" });
		await settle();

		await rest(5001);
		expect(page.getByTestId("root").query()).not.toBeNull();

		dispatch(window, "focus");
		await rest(5001);
		expect(page.getByTestId("root").query()).toBeNull();
	});

	it("keeps the timers paused when the window blurs again before its focus settles", async () => {
		const manager = await renderInPortal();
		manager.add({ title: "title" });
		await settle();

		dispatch(window, "blur");
		dispatch(window, "focus");
		dispatch(window, "blur");

		await rest(5001);
		expect(page.getByTestId("root").query()).not.toBeNull();

		dispatch(window, "focus");
		await rest(5001);
		expect(page.getByTestId("root").query()).toBeNull();
	});

	it("runs the timer of a toast added after the window regained focus while empty", async () => {
		const manager = await renderInPortal();
		manager.add({ id: "manual", title: "manual", timeout: 0 });
		await settle();
		dispatch(window, "blur");
		manager.close("manual");
		await rest(100);
		expect(page.getByTestId("root").query()).toBeNull();

		dispatch(window, "focus");
		await rest(1);
		manager.add({ title: "title" });
		await settle();

		await rest(5001);
		expect(page.getByTestId("root").query()).toBeNull();
	});

	it("runs the timer of a toast a window focus listener adds after the window blurred while empty", async () => {
		const manager = Toast.createToastManager();
		await render(ToastDemo, { toastManager: manager });
		dispatch(window, "blur");
		// Added after the viewport's listener, so it runs before the deferred focus update.
		const addToast = () => manager.add({ title: "title" });
		window.addEventListener("focus", addToast);
		onTestFinished(() => window.removeEventListener("focus", addToast));

		dispatch(window, "focus");
		await settle();
		expect(page.getByTestId("root").query()).not.toBeNull();

		await rest(5001);
		expect(page.getByTestId("root").query()).toBeNull();
	});
});
