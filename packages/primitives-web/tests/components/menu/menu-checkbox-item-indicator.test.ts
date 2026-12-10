// Menu.CheckboxItemIndicator: throws when rendered outside Menu.CheckboxItem; should remove the
// indicator when there is no exit animation defined; should remove the indicator when the
// animation finishes; keeps the indicator mounted to play its exit animation when unchecked…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuItemsCheckboxIndicator from "./fixtures/menu-items-checkbox-indicator.svelte";

const EXIT_ANIMATION = `
  @keyframes test-anim {
    to {
      opacity: 0;
    }
  }
  .animation-test-indicator[data-ending-style] {
    animation: test-anim 1ms;
  }
`;

describe("Menu.CheckboxItemIndicator", () => {
	it("throws when rendered outside Menu.CheckboxItem", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Menu.CheckboxItemIndicator)).rejects.toThrow(
				"Sohedra: <Menu.CheckboxItemIndicator> must be placed within <Menu.CheckboxItem>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("should remove the indicator when there is no exit animation defined", async ({
		onTestFinished,
	}) => {
		const frameCallbacks: FrameRequestCallback[] = [];
		const requestAnimationFrameSpy = vi
			.spyOn(window, "requestAnimationFrame")
			.mockImplementation((callback) => {
				frameCallbacks.push(callback);
				return frameCallbacks.length;
			});
		onTestFinished(() => requestAnimationFrameSpy.mockRestore());

		await render(MenuItemsCheckboxIndicator);

		expect(page.getByTestId("indicator").query()).not.toBe(null);

		await vi.waitFor(() => expect(frameCallbacks.length).toBeGreaterThan(0));
		while (frameCallbacks.length > 0) {
			const callbacks = frameCallbacks.splice(0);
			callbacks.forEach((callback) => callback(performance.now()));
			await settle();
		}
		requestAnimationFrameSpy.mockRestore();

		dispatch(page.getByText("Close", { exact: true }).element(), "click");

		await vi.waitFor(() => {
			expect(page.getByTestId("indicator").query()).toBe(null);
		});
	});

	it("should remove the indicator when the animation finishes", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		let animationFinished = false;
		const notifyAnimationFinished = () => {
			animationFinished = true;
		};

		await render(MenuItemsCheckboxIndicator, {
			css: EXIT_ANIMATION,
			indicator: {
				class: "animation-test-indicator",
				keepMounted: true,
				onanimationend: notifyAnimationFinished,
			},
		});

		expect(page.getByTestId("indicator").element()).not.toHaveAttribute("hidden");

		const closeButton = page.getByText("Close", { exact: true }).element();
		await userEvent.click(closeButton);

		await vi.waitFor(() => {
			expect(animationFinished).toBe(true);
		});
	});

	it("keeps the indicator mounted to play its exit animation when unchecked without keepMounted", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		await render(MenuItemsCheckboxIndicator, {
			css: EXIT_ANIMATION,
			indicator: { class: "animation-test-indicator" },
		});

		expect(page.getByTestId("indicator").element()).not.toBe(null);

		dispatch(page.getByText("Close", { exact: true }).element(), "click");

		expect(page.getByTestId("indicator").element()).toHaveAttribute("data-ending-style");

		await vi.waitFor(() => {
			expect(page.getByTestId("indicator").query()).toBe(null);
		});
	});
});
