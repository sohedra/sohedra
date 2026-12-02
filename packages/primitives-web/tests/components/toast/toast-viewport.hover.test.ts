// Toast.Viewport's hover and touch: when it expands and collapses, and when the toasts' timers
// pause and resume. Time is fake; presses are dispatched, as a real input advances fake time.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastCloseNewest from "./fixtures/toast-close-newest.svelte";
import ToastDemo from "./fixtures/toast-demo.svelte";

function mouseEnter(element: Element) {
	dispatch(element, "mouseover");
	const entered: Element[] = [];
	for (let node: Element | null = element; node; node = node.parentElement) {
		entered.unshift(node);
	}
	entered.forEach((node) => dispatch(node, "mouseenter"));
}

/** A pointer leaving the page from `element`, leaving each of its ancestors. */
function mouseLeave(element: Element) {
	dispatch(element, "mouseout");
	for (let node: Element | null = element; node; node = node.parentElement) {
		dispatch(node, "mouseleave");
	}
}

describe("<Toast.Viewport />", () => {
	it("removes expanded on mouseleave when focus-visible not inside", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();

		await userEvent.click(button);
		const root = await vi.waitFor(() => page.getByTestId("root").element());
		const viewport = page.getByTestId("viewport").element();

		mouseEnter(root);
		expect(viewport).toHaveAttribute("data-expanded");

		mouseLeave(root);
		expect(viewport).not.toHaveAttribute("data-expanded");
	});

	it("keeps expanded on mouseleave when focus-visible is inside", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();
		await userEvent.click(button);
		const root = await vi.waitFor(() => page.getByTestId("root").element());
		const viewport = page.getByTestId("viewport").element();

		await userEvent.keyboard("{F6}");
		await userEvent.tab();

		mouseEnter(root);
		expect(viewport).toHaveAttribute("data-expanded");
		mouseLeave(root);
		expect(viewport).toHaveAttribute("data-expanded");
	});

	it("keeps expanded during an active touch swipe even if mouseleave fires", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();
		await userEvent.click(button);

		const root = await vi.waitFor(() => page.getByTestId("root").element());
		const viewport = page.getByTestId("viewport").element();

		Object.defineProperty(root, "setPointerCapture", {
			value: () => {},
			configurable: true,
		});
		Object.defineProperty(root, "releasePointerCapture", {
			value: () => {},
			configurable: true,
		});

		dispatch(root, "pointerdown", {
			clientX: 100,
			clientY: 100,
			button: 0,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});
		dispatch(root, "pointermove", {
			clientX: 100,
			clientY: 120,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});

		expect(viewport).toHaveAttribute("data-expanded");

		mouseLeave(viewport);

		expect(viewport).toHaveAttribute("data-expanded");

		dispatch(root, "pointerup", {
			clientX: 100,
			clientY: 120,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});

		expect(viewport).not.toHaveAttribute("data-expanded");
	});

	it("keeps expanded when a touch swipe is canceled without leaving the viewport", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();
		await userEvent.click(button);

		const root = await vi.waitFor(() => page.getByTestId("root").element());
		const viewport = page.getByTestId("viewport").element();

		Object.defineProperty(root, "setPointerCapture", {
			value: () => {},
			configurable: true,
		});

		dispatch(root, "pointerdown", {
			clientX: 100,
			clientY: 100,
			button: 0,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});
		dispatch(root, "pointermove", {
			clientX: 100,
			clientY: 120,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});

		expect(root).toHaveAttribute("data-swiping");
		expect(viewport).toHaveAttribute("data-expanded");

		dispatch(root, "pointercancel", {
			clientX: 100,
			clientY: 120,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});

		expect(root).not.toHaveAttribute("data-swiping");
		expect(viewport).toHaveAttribute("data-expanded");
	});

	it("collapses after a touch swipe is canceled if mouseleave already fired", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();
		await userEvent.click(button);

		const root = await vi.waitFor(() => page.getByTestId("root").element());
		const viewport = page.getByTestId("viewport").element();

		Object.defineProperty(root, "setPointerCapture", {
			value: () => {},
			configurable: true,
		});

		dispatch(root, "pointerdown", {
			clientX: 100,
			clientY: 100,
			button: 0,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});
		dispatch(root, "pointermove", {
			clientX: 100,
			clientY: 120,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});

		mouseLeave(viewport);
		dispatch(root, "pointercancel", {
			clientX: 100,
			clientY: 120,
			bubbles: true,
			pointerId: 1,
			pointerType: "touch",
		});

		expect(root).not.toHaveAttribute("data-swiping");
		expect(viewport).not.toHaveAttribute("data-expanded");
	});

	describe("timers", () => {
		useFakeTime();

		it("pauses timers when hovering", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");
			mouseEnter(page.getByTestId("root").element());

			await rest(5001);

			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it("resumes timers when not hovering", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");
			mouseEnter(page.getByTestId("root").element());

			await rest(5000);

			mouseLeave(page.getByTestId("root").element());

			await rest(4999);

			expect(page.getByTestId("root").query()).not.toBe(null);

			await rest(2);

			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("pauses timers when the viewport is focused", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");
			dispatch(document.activeElement as HTMLElement, "keydown", { key: "F6" });

			await rest(5001);

			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it.each(["hovering", "focused"] as const)(
			"keeps timers paused while still %s after the other interaction ends",
			async (remainingInteraction) => {
				await render(ToastDemo, {});

				const addButton = page.getByRole("button", { name: "add" }).element();
				focusVisibly(addButton);
				await settle();
				dispatch(addButton, "click");
				await rest(1000);

				dispatch(addButton, "keydown", { key: "F6" });

				const action = page.getByRole("button", { name: "action" }).element();
				const viewport = page.getByTestId("viewport").element();
				focusVisibly(action);
				await settle();
				expect(action).toHaveFocus();
				mouseEnter(viewport);

				if (remainingInteraction === "hovering") {
					focusVisibly(addButton);
					await settle();
				} else {
					mouseLeave(viewport);
				}
				expect(remainingInteraction === "hovering" ? addButton : action).toHaveFocus();

				await rest(5001);
				expect(page.getByTestId("root").element()).toBeInTheDocument();

				if (remainingInteraction === "hovering") {
					mouseLeave(viewport);
				} else {
					focusVisibly(addButton);
					await settle();
				}
				expect(addButton).toHaveFocus();

				await rest(3999);
				expect(page.getByTestId("root").element()).toBeInTheDocument();

				await rest(2);
				expect(page.getByTestId("root").query()).not.toBeInTheDocument();
			},
		);

		it("restores focus and resumes timers on shift+Tab out of the focused viewport", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			focusVisibly(button);
			await settle();
			dispatch(button, "click");
			dispatch(button, "keydown", { key: "F6" });

			const viewport = page.getByTestId("viewport").element();
			expect(viewport).toHaveFocus();

			await rest(5001);
			expect(page.getByTestId("root").query()).not.toBe(null);

			dispatch(viewport, "keydown", { key: "Tab", shiftKey: true });

			expect(button).toHaveFocus();

			await rest(5001);
			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("keeps timers paused when shift+Tab returns focus inside the viewport", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			focusVisibly(button);
			await settle();
			dispatch(button, "click");

			// Pressing F6 from a control inside the toast makes the restore target
			// itself live inside the viewport.
			const close = document.querySelector('[aria-label="close-press"]') as HTMLElement;
			focusVisibly(close);
			await settle();
			dispatch(close, "keydown", { key: "F6" });

			const viewport = page.getByTestId("viewport").element();
			expect(viewport).toHaveFocus();

			dispatch(viewport, "keydown", { key: "Tab", shiftKey: true });

			expect(close).toHaveFocus();

			await rest(5001);
			// Focus never left the viewport, so the toast must stay put.
			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it("keeps the viewport focused when Tab is pressed without shift", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			focusVisibly(button);
			await settle();
			dispatch(button, "click");
			dispatch(button, "keydown", { key: "F6" });

			const viewport = page.getByTestId("viewport").element();
			dispatch(viewport, "keydown", { key: "Tab" });

			// Forward Tab moves into the toasts, so the viewport must not hand focus back.
			expect(button).not.toHaveFocus();

			await rest(5001);
			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it("collapses and resumes timers on a touch outside the viewport", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");
			mouseEnter(page.getByTestId("root").element());

			const viewport = page.getByTestId("viewport").element();
			expect(viewport).toHaveAttribute("data-expanded");

			await rest(5001);
			expect(page.getByTestId("root").query()).not.toBe(null);

			dispatch(document.body, "pointerdown", { pointerType: "touch" });

			expect(viewport).not.toHaveAttribute("data-expanded");

			await rest(5001);
			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("stays expanded on a touch inside the viewport", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");
			mouseEnter(page.getByTestId("root").element());

			const viewport = page.getByTestId("viewport").element();
			dispatch(viewport, "pointerdown", { pointerType: "touch" });

			expect(viewport).toHaveAttribute("data-expanded");

			await rest(5001);
			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it("ignores a mouse pointerdown outside the viewport", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");
			mouseEnter(page.getByTestId("root").element());

			// Only touch activity ends the paused interaction; a mouse press outside
			// is followed by a `mouseleave`, which handles the collapse instead.
			dispatch(document.body, "pointerdown", { pointerType: "mouse" });

			expect(page.getByTestId("viewport").element()).toHaveAttribute("data-expanded");

			await rest(5001);
			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it("resumes timers when the viewport is blurred", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");
			dispatch(document.activeElement as HTMLElement, "keydown", { key: "F6" });

			await rest(5001);

			focusVisibly(button);
			await settle();

			await rest(5001);

			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("resumes timers when the window regains focus", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();

			dispatch(button, "click");

			expect(page.getByTestId("root").query()).not.toBe(null);

			await rest(1000);

			dispatch(window, "blur");

			await settle();

			await rest(5000);

			expect(page.getByTestId("root").query()).not.toBe(null);

			dispatch(window, "focus");

			await settle();

			await rest(3999);

			expect(page.getByTestId("root").query()).not.toBe(null);

			await rest(2);

			expect(page.getByTestId("root").query()).toBe(null);
		});

		it("keeps timers paused on mouseleave while the window is blurred", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			const root = page.getByTestId("root").element();

			// Hovering pauses the timer.
			mouseEnter(root);
			await rest(1000);

			// The window loses focus while still hovering.
			dispatch(window, "blur");

			await settle();

			// Leaving with the pointer must not resume the timer while the window is
			// blurred, otherwise the toast could expire off-screen.
			mouseLeave(root);
			await rest(10000);

			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it("keeps timers paused on viewport blur while the window is blurred", async () => {
			await render(ToastDemo, {});

			const button = page.getByRole("button", { name: "add" }).element();
			dispatch(button, "click");

			dispatch(document.activeElement as HTMLElement, "keydown", { key: "F6" });
			expect(page.getByTestId("viewport").element()).toHaveFocus();

			await rest(1000);

			dispatch(window, "blur");

			await settle();

			focusVisibly(button);
			await settle();

			await rest(10000);

			expect(page.getByTestId("root").query()).not.toBe(null);
		});

		it("collapses a deferred mouseleave after a closing toast is removed while blurred", async () => {
			const animationsDisabled = globalThis.SOHEDRA_ANIMATIONS_DISABLED;
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			try {
				await render(ToastCloseNewest, {});

				const button = page.getByRole("button", { name: "add" }).element();
				dispatch(button, "click");
				dispatch(button, "click");

				const viewport = page.getByTestId("viewport").element();
				const newestRoot = page.getByTestId("root").elements()[0]!;
				let finishAnimation!: () => void;
				const animationFinished = new Promise<void>((resolve) => {
					finishAnimation = resolve;
				});

				Object.defineProperty(newestRoot, "getAnimations", {
					value: () => [{ finished: animationFinished }],
					configurable: true,
				});

				mouseEnter(viewport);
				expect(viewport).toHaveAttribute("data-expanded");

				dispatch(page.getByRole("button", { name: "close newest" }), "click");
				expect(newestRoot).toHaveAttribute("data-ending-style");

				mouseLeave(viewport);

				dispatch(window, "blur");

				await settle();

				await rest(20);
				finishAnimation();
				await Promise.resolve();

				await settle();

				// The exit waits a real frame before it reads the animations: wait for the removal.
				await vi.waitFor(() => expect(page.getByTestId("root").elements()).toHaveLength(1));
				expect(viewport).not.toHaveAttribute("data-expanded");
			} finally {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = animationsDisabled;
			}
		});
	});
});
