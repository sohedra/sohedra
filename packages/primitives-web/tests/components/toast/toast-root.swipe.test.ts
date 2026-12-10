// Toast.Root's swipe to dismiss: the directions, the threshold and axis lock, the movement
// variables, and a drag that ends elsewhere. Pointer events are dispatched; the toast is
// dismissed by the distance and speed of the swipe.
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { Toast } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { simulateSwipe, stubPointerCapture, firePointer } from "../../kit/kit-swipe.js";
import ToastSwipeStatic from "./fixtures/toast-swipe-static.svelte";
import ToastSwipe from "./fixtures/toast-swipe.svelte";
import ToastWithProvider from "./fixtures/toast-with-provider.svelte";

describe("<Toast.Root />", () => {
	describe("swipe behavior", () => {
		function renderSwipe(swipeDirection: Toast.Root.Props["swipeDirection"], toastOptions = {}) {
			return render(ToastWithProvider, {
				app: ToastSwipe,
				appProps: { swipeDirection, toastOptions },
			});
		}

		it.each([
			["left", -60, 0],
			["right", 60, 0],
			["up", 0, -60],
			["down", 0, 60],
		] as const)("dismisses with a real %s pointer swipe", async (direction, deltaX, deltaY) => {
			await renderSwipe(direction);

			dispatch(page.getByRole("button", { name: "add toast" }), "click");
			const toastElement = page.getByTestId("toast-root").element();
			stubPointerCapture(toastElement);
			const rect = toastElement.getBoundingClientRect();
			const start = {
				clientX: rect.left + rect.width / 2,
				clientY: rect.top + rect.height / 2,
			};

			// No browser here emulates a touch pointer: its events are dispatched with the touch type.
			firePointer(toastElement, "pointerdown", { ...start, button: 0, pointerType: "touch" });
			firePointer(toastElement, "pointermove", {
				clientX: start.clientX + Math.sign(deltaX),
				clientY: start.clientY + Math.sign(deltaY),
				pointerType: "touch",
			});
			firePointer(toastElement, "pointermove", {
				clientX: start.clientX + deltaX,
				clientY: start.clientY + deltaY,
				pointerType: "touch",
			});
			firePointer(toastElement, "pointerup", {
				...start,
				clientX: start.clientX + deltaX,
				clientY: start.clientY + deltaY,
				pointerType: "touch",
			});

			await vi.waitFor(() => expect(page.getByTestId("toast-root").query()).toBe(null));
		});

		it("closes toast when swiping in the specified direction beyond threshold", async () => {
			await renderSwipe("up");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			// Swipe up (starting at y=100, ending at y=55, which is > 40px threshold)
			simulateSwipe(toastElement, 100, 100, 100, 55);

			await vi.waitFor(() => {
				expect(page.getByTestId("toast-root").query()).toBe(null);
			});
		});

		it("locks to a single axis on the first move of a two-axis swipe", async () => {
			await renderSwipe(["down", "right"]);

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();
			stubPointerCapture(toastElement);

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				bubbles: true,
				pointerId: 1,
			});
			dispatch(toastElement, "pointermove", {
				clientX: 101,
				clientY: 101,
				bubbles: true,
				pointerId: 1,
			});
			dispatch(toastElement, "pointermove", {
				clientX: 120,
				clientY: 150,
				bubbles: true,
				pointerId: 1,
			});

			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px");
			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-y")).not.toBe("0px");

			dispatch(toastElement, "pointerup", {
				clientX: 120,
				clientY: 150,
				bubbles: true,
				pointerId: 1,
			});
		});

		it("does not close toast when swiping in the specified direction below threshold", async () => {
			await renderSwipe("up");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			// Swipe up but only by 10px (below 40px threshold)
			simulateSwipe(toastElement, 100, 100, 100, 90);

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
		});

		it("does not close toast when swiping in a non-specified direction", async () => {
			await renderSwipe("up");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			// Swipe down (opposite of allowed direction)
			simulateSwipe(toastElement, 100, 100, 100, 150);

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
		});

		describe("supports multiple swipe directions", () => {
			it("up + right", async () => {
				await renderSwipe(["up", "right"]);

				const addToast = page.getByRole("button", { name: "add toast" }).element();

				dispatch(addToast, "click");

				// Swipe right
				simulateSwipe(page.getByTestId("toast-root").element(), 100, 100, 150, 100);

				await vi.waitFor(() => {
					expect(page.getByTestId("toast-root").query()).toBe(null);
				});

				dispatch(addToast, "click");

				// Swipe up
				simulateSwipe(page.getByTestId("toast-root").element(), 100, 100, 100, 50);

				await vi.waitFor(() => {
					expect(page.getByTestId("toast-root").query()).toBe(null);
				});
			});

			it("right + left", async () => {
				await renderSwipe(["right", "left"]);

				const addToast = page.getByRole("button", { name: "add toast" }).element();

				dispatch(addToast, "click");

				// Swipe right
				simulateSwipe(page.getByTestId("toast-root").element(), 100, 100, 150, 100);

				await vi.waitFor(() => {
					expect(page.getByTestId("toast-root").query()).toBe(null);
				});

				dispatch(addToast, "click");

				// Swipe left
				simulateSwipe(page.getByTestId("toast-root").element(), 100, 100, 50, 100);

				await vi.waitFor(() => {
					expect(page.getByTestId("toast-root").query()).toBe(null);
				});
			});

			it("up + down", async () => {
				await renderSwipe(["up", "down"]);

				const addToast = page.getByRole("button", { name: "add toast" }).element();

				dispatch(addToast, "click");

				// Swipe up
				simulateSwipe(page.getByTestId("toast-root").element(), 100, 100, 100, 50);

				await vi.waitFor(() => {
					expect(page.getByTestId("toast-root").query()).toBe(null);
				});

				dispatch(addToast, "click");

				// Swipe down
				simulateSwipe(page.getByTestId("toast-root").element(), 100, 100, 100, 150);

				await vi.waitFor(() => {
					expect(page.getByTestId("toast-root").query()).toBe(null);
				});
			});
		});

		it("cancels a vertical swipe when the pointer changes its mind", async () => {
			await renderSwipe("up");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
			});
			dispatch(toastElement, "pointermove", {
				clientX: 100,
				clientY: 99,
				movementY: -1,
				pointerId: 1,
			});

			// Swipe up well past the dismiss threshold to arm the gesture.
			dispatch(toastElement, "pointermove", {
				clientX: 100,
				clientY: 10,
				movementY: -89,
				pointerId: 1,
			});
			expect(toastElement).toHaveAttribute("data-swipe-direction", "up");

			// Reversing moves the cancel baseline to the turning point, so the swipe
			// is now measured as zero progress from there rather than 50px from the
			// original press, and the change of mind wins.
			dispatch(toastElement, "pointermove", {
				clientX: 100,
				clientY: 50,
				movementY: 40,
				pointerId: 1,
			});
			dispatch(toastElement, "pointerup", { clientX: 100, clientY: 50, pointerId: 1 });

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");
			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-y")).toBe("0px");
		});

		it("cancels a horizontal swipe when the pointer changes its mind", async () => {
			await renderSwipe("right");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
			});
			dispatch(toastElement, "pointermove", {
				clientX: 101,
				clientY: 100,
				movementX: 1,
				pointerId: 1,
			});

			dispatch(toastElement, "pointermove", {
				clientX: 190,
				clientY: 100,
				movementX: 89,
				pointerId: 1,
			});
			expect(toastElement).toHaveAttribute("data-swipe-direction", "right");

			dispatch(toastElement, "pointermove", {
				clientX: 150,
				clientY: 100,
				movementX: -40,
				pointerId: 1,
			});
			dispatch(toastElement, "pointerup", { clientX: 150, clientY: 100, pointerId: 1 });

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");
			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px");
		});

		it("locks the gesture to the horizontal axis when it starts sideways", async () => {
			await renderSwipe(["down", "right"]);

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
			});
			dispatch(toastElement, "pointermove", { clientX: 100, clientY: 100, pointerId: 1 });

			// Mostly sideways, so the gesture locks to the horizontal axis.
			dispatch(toastElement, "pointermove", { clientX: 95, clientY: 98, pointerId: 1 });

			// Left is not a dismissible direction, so nothing gets armed.
			dispatch(toastElement, "pointermove", { clientX: 90, clientY: 98, pointerId: 1 });
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");

			// Back at the origin the horizontal delta is exactly zero.
			dispatch(toastElement, "pointermove", { clientX: 100, clientY: 98, pointerId: 1 });
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");

			// Dragging far downwards and slightly right: without the axis lock the
			// larger vertical delta would arm `down` instead.
			dispatch(toastElement, "pointermove", { clientX: 110, clientY: 220, pointerId: 1 });
			expect(toastElement).toHaveAttribute("data-swipe-direction", "right");

			dispatch(toastElement, "pointermove", { clientX: 160, clientY: 220, pointerId: 1 });
			dispatch(toastElement, "pointerup", { clientX: 160, clientY: 220, pointerId: 1 });

			await vi.waitFor(() => {
				expect(page.getByTestId("toast-root").query()).toBe(null);
			});
		});

		it("locks the gesture to the vertical axis when it starts upright", async () => {
			await renderSwipe(["down", "right"]);

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
			});
			dispatch(toastElement, "pointermove", { clientX: 100, clientY: 100, pointerId: 1 });

			// Mostly upright, so the gesture locks to the vertical axis.
			dispatch(toastElement, "pointermove", { clientX: 98, clientY: 95, pointerId: 1 });

			dispatch(toastElement, "pointermove", { clientX: 98, clientY: 90, pointerId: 1 });
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");

			dispatch(toastElement, "pointermove", { clientX: 98, clientY: 100, pointerId: 1 });
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");

			// Dragging far to the right and slightly down: without the axis lock the
			// larger horizontal delta would arm `right` instead.
			dispatch(toastElement, "pointermove", { clientX: 220, clientY: 110, pointerId: 1 });
			expect(toastElement).toHaveAttribute("data-swipe-direction", "down");

			dispatch(toastElement, "pointermove", { clientX: 220, clientY: 160, pointerId: 1 });
			dispatch(toastElement, "pointerup", { clientX: 220, clientY: 160, pointerId: 1 });

			await vi.waitFor(() => {
				expect(page.getByTestId("toast-root").query()).toBe(null);
			});
		});

		it("does not start a swipe from a non-primary pointer button", async () => {
			await renderSwipe("right");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 2,
				pointerId: 1,
			});

			expect(toastElement).not.toHaveAttribute("data-swiping");

			dispatch(toastElement, "pointermove", { clientX: 200, clientY: 100, pointerId: 1 });
			dispatch(toastElement, "pointerup", { clientX: 200, clientY: 100, pointerId: 1 });

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
		});

		it("applies [data-swiping] attribute when swiping", async () => {
			await renderSwipe("up");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
			});

			expect(toastElement.getAttribute("data-swiping")).toBe("");
		});

		it("dismisses toast when swiped down with downward swipe direction", async () => {
			await renderSwipe("down");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();
			simulateSwipe(toastElement, 100, 100, 100, 150);

			expect(page.getByTestId("toast-root").query()).toBe(null);
		});

		it("dismisses toast when swiped left with leftward swipe direction", async () => {
			await renderSwipe("left");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();
			simulateSwipe(toastElement, 100, 100, 50, 100);

			expect(page.getByTestId("toast-root").query()).toBe(null);
		});

		it("dismisses toast when swiped right with rightward swipe direction", async () => {
			await renderSwipe("right");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();
			simulateSwipe(toastElement, 100, 100, 150, 100);

			expect(page.getByTestId("toast-root").query()).toBe(null);
		});

		it("allows swiping in multiple directions when specified", async () => {
			await renderSwipe(["up", "right"]);

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			// First test upward swipe
			simulateSwipe(toastElement, 100, 100, 100, 50);

			expect(page.getByTestId("toast-root").query()).toBe(null);

			dispatch(page.getByRole("button", { name: "add toast" }), "click");
			const secondToastElement = page.getByTestId("toast-root").element();

			simulateSwipe(secondToastElement, 100, 100, 150, 100);

			expect(page.getByTestId("toast-root").query()).toBe(null);
		});

		it("does not dismiss when swiped in non-specified direction", async () => {
			await renderSwipe("up");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			// Swipe right (not allowed)
			simulateSwipe(toastElement, 100, 100, 150, 100);

			expect(page.getByTestId("toast-root").query()).not.toBe(null);

			// Swipe down (not allowed)
			simulateSwipe(toastElement, 100, 100, 100, 150);

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
		});

		it("does not dismiss when swipe distance is below threshold", async () => {
			await renderSwipe("up");

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			// Small upward swipe (below threshold)
			simulateSwipe(toastElement, 100, 100, 100, 95);

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
		});

		it("prevents native touchmove only during an active touch swipe", async () => {
			await render(ToastSwipeStatic, {});

			const toastElement = page.getByTestId("toast-root").element();
			stubPointerCapture(toastElement, false);

			const beforeSwipeEvent = new Event("touchmove", { bubbles: true, cancelable: true });
			toastElement.dispatchEvent(beforeSwipeEvent);
			expect(beforeSwipeEvent.defaultPrevented).toBe(false);

			dispatch(toastElement, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
				pointerType: "touch",
			});

			const duringSwipeEvent = new Event("touchmove", { bubbles: true, cancelable: true });
			toastElement.dispatchEvent(duringSwipeEvent);
			expect(duringSwipeEvent.defaultPrevented).toBe(true);

			dispatch(toastElement, "pointercancel", { pointerId: 1, pointerType: "touch" });

			const afterSwipeEvent = new Event("touchmove", { bubbles: true, cancelable: true });
			toastElement.dispatchEvent(afterSwipeEvent);
			expect(afterSwipeEvent.defaultPrevented).toBe(false);
		});

		it("does not start swiping from elements with the data-sohedra-swipe-ignore attribute", async () => {
			await render(ToastSwipeStatic, { ignore: "data-sohedra-swipe-ignore" });

			const toastElement = page.getByTestId("toast-root").element();
			const ignoreTarget = page.getByTestId("ignore-target").element();

			dispatch(ignoreTarget, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
			});

			expect(toastElement).not.toHaveAttribute("data-swiping");
		});

		it("does not start swiping from elements with the legacy data-swipe-ignore attribute", async () => {
			await render(ToastSwipeStatic, { ignore: "data-swipe-ignore" });

			const toastElement = page.getByTestId("toast-root").element();
			const ignoreTarget = page.getByTestId("ignore-target").element();

			dispatch(ignoreTarget, "pointerdown", {
				clientX: 100,
				clientY: 100,
				button: 0,
				pointerId: 1,
			});

			expect(toastElement).not.toHaveAttribute("data-swiping");
		});

		it("ignores swipe gestures when toast is anchored", async () => {
			const anchor = document.createElement("div");
			document.body.appendChild(anchor);
			onTestFinished(() => anchor.remove());

			await renderSwipe("up", { positionerProps: { anchor } });

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			simulateSwipe(toastElement, 100, 100, 100, 55);

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
		});
	});
});
