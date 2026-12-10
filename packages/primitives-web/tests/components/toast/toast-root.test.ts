// Toast.Root: its CSS variables and state marks, the label ids it wires, readding and remounting
// toasts that are ending, Escape and F6, and a root with objects recreated every render.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { toastRootStateMapping } from "#lib/components/toast/toast-attributes.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { injectStyle } from "../../kit/kit-style.js";
import { simulateSwipe, stubPointerCapture } from "../../kit/kit-swipe.js";
import ToastDemo from "./fixtures/toast-demo.svelte";
import ToastIndexKeyed from "./fixtures/toast-index-keyed.svelte";
import ToastLabels from "./fixtures/toast-labels.svelte";
import ToastPortaledButton from "./fixtures/toast-portaled-button.svelte";
import ToastReadd from "./fixtures/toast-readd.svelte";
import ToastRecreated from "./fixtures/toast-recreated.svelte";
import ToastRemount from "./fixtures/toast-remount.svelte";
import ToastResizable from "./fixtures/toast-resizable.svelte";
import ToastStacking from "./fixtures/toast-stacking.svelte";
import ToastWithProvider from "./fixtures/toast-with-provider.svelte";

describe("<Toast.Root />", () => {
	it("maps the active swipe direction to its data attribute", () => {
		expect(toastRootStateMapping.swipeDirection!("left")).toEqual({
			"data-swipe-direction": "left",
		});
	});

	it("sets the vertical offset CSS variable", async () => {
		await render(ToastDemo, {});

		await userEvent.click(page.getByRole("button", { name: "add" }).element());

		expect(page.getByTestId("root").element().style.getPropertyValue("--toast-offset-y")).not.toBe(
			"",
		);
	});

	it("keeps dynamic title and description ids synchronized with mounted label parts", async () => {
		await render(ToastLabels, {});
		const root = page.getByTestId("root").element();

		expect(root).toHaveAttribute("aria-labelledby", page.getByTestId("title").element().id);
		expect(root).toHaveAttribute("aria-describedby", page.getByTestId("description").element().id);

		await userEvent.click(page.getByRole("button", { name: "explicit" }).element());
		expect(root).toHaveAttribute("aria-labelledby", page.getByTestId("title").element().id);
		expect(root).toHaveAttribute("aria-describedby", page.getByTestId("description").element().id);
		expect(page.getByTestId("title").element()).toHaveTextContent("Explicit title");
		expect(page.getByTestId("description").element()).toHaveTextContent("Explicit description");

		await userEvent.click(page.getByRole("button", { name: "none" }).element());
		expect(root).not.toHaveAttribute("aria-labelledby");
		expect(root).not.toHaveAttribute("aria-describedby");

		await userEvent.click(page.getByRole("button", { name: "restore" }).element());
		expect(root).toHaveAttribute("aria-labelledby", page.getByTestId("title").element().id);
		expect(root).toHaveAttribute("aria-describedby", page.getByTestId("description").element().id);
		expect(page.getByTestId("title").element()).toHaveTextContent("Toast title");
		expect(page.getByTestId("description").element()).toHaveTextContent("Toast description");
	});

	it("recalculates height when content mutates", async () => {
		await render(ToastWithProvider, { app: ToastResizable });

		const toastRoot = await vi.waitFor(() => page.getByTestId("toast-root").element());

		await vi.waitFor(() => {
			const height = toastRoot.style.getPropertyValue("--toast-height");
			expect(height).not.toBe("");
		});

		const initialHeight = parseInt(toastRoot.style.getPropertyValue("--toast-height"), 10);

		dispatch(page.getByRole("button", { name: "update" }), "click");

		await vi.waitFor(() => {
			const newHeight = parseInt(toastRoot.style.getPropertyValue("--toast-height"), 10);
			expect(newHeight).toBeGreaterThan(initialHeight);
		});
	});

	it("clears the starting state and restores the height when re-adding an ending toast", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		injectStyle(`
      [data-testid="toast-root"] {
        opacity: 1;
        transition: opacity 10s;
      }

      [data-testid="toast-root"][data-ending-style] {
        opacity: 0;
      }
    `);

		await render(ToastWithProvider, { app: ToastReadd });

		await userEvent.click(page.getByRole("button", { name: "add" }).element());
		const toastRoot = page.getByTestId("toast-root").element();
		expect(toastRoot).not.toHaveAttribute("data-starting-style");
		const initialHeight = toastRoot.style.getPropertyValue("--toast-height");
		expect(initialHeight).not.toBe("");

		await userEvent.click(page.getByRole("button", { name: "close" }).element());
		expect(toastRoot).toHaveAttribute("data-ending-style");
		expect(toastRoot.style.getPropertyValue("--toast-height")).toBe("");

		await userEvent.click(page.getByRole("button", { name: "add" }).element());
		expect(page.getByTestId("toast-root").element()).toBe(toastRoot);

		await vi.waitFor(() => {
			expect(toastRoot).not.toHaveAttribute("data-starting-style");
		});
		await vi.waitFor(() => {
			expect(toastRoot.style.getPropertyValue("--toast-height")).toBe(initialHeight);
		});
	});

	it("registers an active toast after its root remounts", async () => {
		await render(ToastWithProvider, { app: ToastRemount });

		await userEvent.click(page.getByRole("button", { name: "add" }).element());
		const initialRoot = page.getByTestId("toast-root").element();
		expect(initialRoot).not.toHaveAttribute("data-starting-style");
		const initialHeight = parseInt(initialRoot.style.getPropertyValue("--toast-height"), 10);

		await userEvent.click(page.getByRole("button", { name: "hide" }).element());
		expect(page.getByTestId("toast-root").query()).toBe(null);

		await userEvent.click(page.getByRole("button", { name: "show" }).element());
		const remountedRoot = page.getByTestId("toast-root").element();
		expect(remountedRoot).not.toBe(initialRoot);

		await vi.waitFor(() => {
			const remountedHeight = parseInt(remountedRoot.style.getPropertyValue("--toast-height"), 10);
			expect(remountedHeight).toBeGreaterThan(initialHeight);
		});

		await userEvent.keyboard("{F6}");
		await userEvent.keyboard("{Tab}");

		expect(remountedRoot).toHaveFocus();
	});

	it("keeps stacking intact when re-adding an ending toast among other toasts", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		injectStyle(`
      [data-testid^="toast-"] {
        opacity: 1;
        transition: opacity 10s;
      }

      [data-testid^="toast-"][data-ending-style] {
        opacity: 0;
      }
    `);

		await render(ToastWithProvider, { app: ToastStacking });

		await userEvent.click(page.getByRole("button", { name: "add-1" }).element());
		await userEvent.click(page.getByRole("button", { name: "add-2" }).element());
		await userEvent.click(page.getByRole("button", { name: "close-1" }).element());

		const toast1 = page.getByTestId("toast-t1").element();
		expect(toast1).toHaveAttribute("data-ending-style");

		await userEvent.click(page.getByRole("button", { name: "add-1" }).element());

		await vi.waitFor(() => {
			expect(toast1).not.toHaveAttribute("data-starting-style");
		});
		await vi.waitFor(() => {
			expect(toast1.style.getPropertyValue("--toast-height")).not.toBe("");
		});

		// The revived toast is frontmost and its content is not hidden as "behind".
		expect(toast1.style.getPropertyValue("--toast-index")).toBe("0");
		expect(page.getByTestId("content-t1").element()).not.toHaveAttribute("data-behind");

		// The unrelated toast is unaffected and stacks behind the revived one.
		const toast2 = page.getByTestId("toast-t2").element();
		expect(toast2).not.toHaveAttribute("data-ending-style");
		expect(toast2.style.getPropertyValue("--toast-index")).toBe("1");
		expect(page.getByTestId("content-t2").element()).toHaveAttribute("data-behind");
	});

	it("clears swipe state when re-adding a swipe-dismissed toast", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		injectStyle(`
      [data-testid="toast-root"] {
        opacity: 1;
        transition: opacity 10s;
      }

      [data-testid="toast-root"][data-ending-style] {
        opacity: 0;
      }
    `);

		await render(ToastWithProvider, {
			app: ToastReadd,
			appProps: { swipeDirection: "right" },
		});

		await userEvent.click(page.getByRole("button", { name: "add" }).element());
		const toastRoot = page.getByTestId("toast-root").element();
		stubPointerCapture(toastRoot);

		simulateSwipe(toastRoot, 100, 100, 160, 100);

		expect(toastRoot).toHaveAttribute("data-ending-style");
		expect(toastRoot).toHaveAttribute("data-swipe-direction", "right");

		await userEvent.click(page.getByRole("button", { name: "add" }).element());
		expect(page.getByTestId("toast-root").element()).toBe(toastRoot);

		await vi.waitFor(() => {
			expect(toastRoot).not.toHaveAttribute("data-starting-style");
		});
		await vi.waitFor(() => {
			expect(toastRoot).not.toHaveAttribute("data-swipe-direction");
		});
		expect(toastRoot.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px");
		expect(toastRoot.style.getPropertyValue("--toast-swipe-movement-y")).toBe("0px");
	});

	it("clears swipe state when a retained root is reused for another toast", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		injectStyle(`
      [data-testid^="root-"] {
        opacity: 1;
        transition: opacity 10s;
      }

      [data-testid^="root-"][data-ending-style] {
        opacity: 0;
      }
    `);

		await render(ToastWithProvider, {
			app: ToastIndexKeyed,
			appProps: { swipeDirection: "right" },
		});

		const addButton = page.getByRole("button", { name: "add" }).element();
		await userEvent.click(addButton);
		await userEvent.click(addButton);
		await userEvent.click(addButton);

		const swipedRoot = page.getByTestId("root-1").element();
		stubPointerCapture(swipedRoot);

		simulateSwipe(swipedRoot, 100, 100, 160, 100);
		expect(swipedRoot).toHaveAttribute("data-swipe-direction", "right");

		// Index keys shift every retained root onto a different toast, so this root now
		// renders a toast that was never swiped.
		await userEvent.click(addButton);
		expect(page.getByTestId("root-1").element()).toBe(swipedRoot);

		await vi.waitFor(() => {
			expect(swipedRoot).not.toHaveAttribute("data-swipe-direction");
		});
		expect(swipedRoot).not.toHaveAttribute("data-ending-style");
		expect(swipedRoot.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px");
		expect(swipedRoot.style.getPropertyValue("--toast-swipe-movement-y")).toBe("0px");
	});

	it("moves focus to the next toast when closing in an index-keyed list", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		injectStyle(`
      [data-testid^="root-"] {
        opacity: 1;
        transition: opacity 10s;
      }

      [data-testid^="root-"][data-ending-style] {
        opacity: 0;
      }
    `);

		await render(ToastWithProvider, { app: ToastIndexKeyed });

		// With index keys, each add shifts every retained root to a different toast,
		// so the store refs must be re-registered per toast id.
		await userEvent.click(page.getByRole("button", { name: "add" }).element());
		await userEvent.click(page.getByRole("button", { name: "add" }).element());
		await userEvent.click(page.getByRole("button", { name: "add" }).element());

		await userEvent.keyboard("{F6}");
		await userEvent.keyboard("{Tab}");
		expect(page.getByTestId("root-0").element()).toHaveFocus();

		await userEvent.keyboard("{Escape}");

		// Focus hands off to the next active toast, not the one animating out.
		await vi.waitFor(() => {
			expect(page.getByTestId("root-1").element()).toHaveFocus();
		});
	});

	// requires :focus-visible check
	it("closes when pressing escape", async () => {
		await render(ToastDemo, {});

		const button = page.getByRole("button", { name: "add" }).element();

		focusVisibly(button);
		await settle();
		await userEvent.click(button);

		await userEvent.keyboard("{F6}");
		await userEvent.keyboard("{Tab}");
		await userEvent.keyboard("{Escape}");

		expect(page.getByTestId("root").query()).toBe(null);
	});

	it("ignores Escape when focus is in portaled content", async () => {
		await render(ToastWithProvider, { app: ToastPortaledButton });

		await userEvent.click(page.getByRole("button", { name: "add" }).element());

		// The button is a React child of the toast, so the key event bubbles to the
		// toast, but it lives outside the toast in the DOM and owns the Escape key.
		focusVisibly(page.getByTestId("portaled").element());
		await settle();
		await userEvent.keyboard("{Escape}");

		expect(page.getByTestId("root").query()).not.toBe(null);
	});

	describe("object identity", () => {
		// A regression test of the original's.
		// Toast calculations should use ID-based lookups, not referential equality
		it("works correctly when toast objects are recreated (not referentially equal)", async () => {
			// The list wraps useToastManager and creates NEW toast objects by spreading them. This is
			// a common pattern when users want to add type-safety to the data field or transform
			// toast properties.
			await render(ToastWithProvider, { app: ToastRecreated });

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = await vi.waitFor(() => page.getByTestId("toast-root").element());

			// Verify the toast index is correctly calculated (should be 0, not -1)
			// The --toast-index CSS variable is set based on the domIndex calculation
			await vi.waitFor(() => {
				const toastIndex = toastElement.style.getPropertyValue("--toast-index");
				expect(toastIndex).toBe("0");
			});

			// Verify the close button works (which also relies on ID-based lookup)
			dispatch(page.getByTestId("toast-close"), "click");

			await vi.waitFor(() => {
				expect(page.getByTestId("toast-root").query()).toBe(null);
			});
		});

		it("correctly calculates indices for multiple toasts with recreated objects", async () => {
			await render(ToastWithProvider, { app: ToastRecreated, appProps: { many: true } });

			dispatch(page.getByRole("button", { name: "add toasts" }), "click");

			// Wait for all toasts to appear
			const toasts = await vi.waitFor(() => page.getByTestId(/^toast-/).elements());
			expect(toasts).toHaveLength(3);

			// Verify each toast has a valid (non-negative) index
			await vi.waitFor(() => {
				const toastIndexes = toasts.map((toastEl) =>
					parseInt(toastEl.style.getPropertyValue("--toast-index"), 10),
				);
				expect(toastIndexes.every((toastIndex) => toastIndex >= 0)).toBe(true);
			});
		});
	});
});
