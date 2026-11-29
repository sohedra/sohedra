// Radio.Indicator: the error outside a Radio.Root, and how it leaves and enters as the selection
// moves, with and without animations. Animations are off unless a case turns them on.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import RadioIndicator from "#lib/components/radio/radio-indicator.svelte";

import { dispatch } from "../../kit/kit-events.js";
import { injectStyle } from "../../kit/kit-style.js";
import RadioIndicatorSelect from "./fixtures/radio-indicator-select.svelte";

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

describe("Radio.Indicator", () => {
	it("throws a descriptive error when rendered outside Radio.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(RadioIndicator)).rejects.toThrow(
				"Sohedra: <Radio.Indicator> must be placed within <Radio.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("unmounts once its radio is unchecked when no exit animation is defined", async () => {
		const screen = await render(RadioIndicatorSelect, {
			second: "a",
			indicator: { class: "animation-test-indicator" },
			secondIndicator: { class: "animation-test-indicator" },
		});
		const indicator = screen.getByTestId("indicator-a");
		expect(indicator.query()).not.toBe(null);

		await userEvent.click(screen.getByText("Close"));

		await expect.poll(() => indicator.query()).toBe(null);
	});

	describe("with animations", () => {
		it("runs its exit animation to the end once its radio is unchecked", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(EXIT_ANIMATION);
			let animationFinished = false;
			const screen = await render(RadioIndicatorSelect, {
				second: "a",
				indicator: {
					class: "animation-test-indicator",
					keepMounted: true,
					onanimationend: () => {
						animationFinished = true;
					},
				},
				secondIndicator: { class: "animation-test-indicator", keepMounted: true },
			});
			expect(screen.getByTestId("indicator-a").query()).not.toBe(null);

			await userEvent.click(screen.getByText("Close"));

			await expect.poll(() => animationFinished).toBe(true);
		});

		it("enters through data-starting-style when it mounts", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(`
				.animation-test-indicator {
					transition: opacity 1ms;
				}

				.animation-test-indicator[data-starting-style],
				.animation-test-indicator[data-ending-style] {
					opacity: 0;
				}
			`);
			let transitionFinished = false;
			const screen = await render(RadioIndicatorSelect, {
				initial: "b",
				next: "a",
				buttonText: "Select a",
				indicator: {
					class: "animation-test-indicator",
					ontransitionend: () => {
						transitionFinished = true;
					},
				},
				secondIndicator: { class: "animation-test-indicator" },
			});
			const indicator = screen.getByTestId("indicator-a");
			expect(indicator.query()).toBe(null);

			await userEvent.click(screen.getByText("Select a"));

			await expect.poll(() => transitionFinished).toBe(true);
			expect(indicator.query()).not.toBe(null);
		});

		it("shows data-ending-style before it unmounts", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(EXIT_ANIMATION);
			const screen = await render(RadioIndicatorSelect, {
				buttonText: "Select b",
				indicator: { class: "animation-test-indicator" },
				secondIndicator: { class: "animation-test-indicator" },
			});
			const indicator = screen.getByTestId("indicator-a");
			expect(indicator.query()).not.toBe(null);

			// A real click can wait a frame, long enough for the 1 ms animation to finish.
			dispatch(screen.getByText("Select b"), "click");

			expect(indicator.element()).toHaveAttribute("data-ending-style");
			await expect.poll(() => indicator.query()).toBe(null);
		});
	});
});
