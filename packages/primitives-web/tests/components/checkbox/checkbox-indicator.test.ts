// Checkbox.Indicator: the error outside a Checkbox.Root, when it is mounted (checked, mixed,
// keepMounted), and its enter and exit animations. Animations are off unless a case turns them on.

import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import CheckboxIndicator from "#lib/components/checkbox/checkbox-indicator.svelte";

import { dispatch } from "../../kit/kit-events.js";
import { injectStyle } from "../../kit/kit-style.js";
import CheckboxDemo from "./fixtures/checkbox-demo.svelte";
import CheckboxIndicatorToggle from "./fixtures/checkbox-indicator-toggle.svelte";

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

describe("Checkbox.Indicator", () => {
	it("throws a descriptive error when rendered outside Checkbox.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(CheckboxIndicator)).rejects.toThrow(
				"Sohedra: <Checkbox.Indicator> must be placed within <Checkbox.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("renders nothing while unchecked", async () => {
		const screen = await render(CheckboxDemo, { indicator: {} });
		expect(screen.getByTestId("indicator").query()).toBe(null);
	});

	it("renders while checked", async () => {
		const screen = await render(CheckboxDemo, { indicator: {}, checked: true });
		expect(screen.getByTestId("indicator").query()).not.toBe(null);
	});

	describe("keepMounted", () => {
		it("stays mounted while unchecked", async () => {
			const screen = await render(CheckboxDemo, { indicator: { keepMounted: true } });
			expect(screen.getByTestId("indicator").query()).not.toBe(null);
		});

		it("stays mounted while checked", async () => {
			const screen = await render(CheckboxDemo, {
				checked: true,
				indicator: { keepMounted: true },
			});
			expect(screen.getByTestId("indicator").query()).not.toBe(null);
		});

		it("stays mounted while indeterminate", async () => {
			const screen = await render(CheckboxDemo, {
				indeterminate: true,
				indicator: { keepMounted: true },
			});
			expect(screen.getByTestId("indicator").query()).not.toBe(null);
		});
	});

	it("unmounts once unchecked when no exit animation is defined", async () => {
		const screen = await render(CheckboxIndicatorToggle);
		const indicator = screen.getByTestId("indicator");
		expect(indicator.query()).not.toBe(null);

		await userEvent.click(screen.getByText("Toggle"));

		await expect.poll(() => indicator.query()).toBe(null);
	});

	describe("with animations", () => {
		it("runs its exit animation to the end once unchecked", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(EXIT_ANIMATION);
			let animationFinished = false;
			const screen = await render(CheckboxIndicatorToggle, {
				indicator: {
					class: "animation-test-indicator",
					keepMounted: true,
					onanimationend: () => {
						animationFinished = true;
					},
				},
			});
			expect(screen.getByTestId("indicator").query()).not.toBe(null);

			await userEvent.click(screen.getByText("Toggle"));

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
			const getAnimations = vi.fn((): Animation[] => []);
			const screen = await render(CheckboxIndicatorToggle, {
				initial: false,
				indicator: {
					class: "animation-test-indicator",
					ontransitionend: () => {
						transitionFinished = true;
					},
					// Replaces getAnimations from an attachment.
					[createAttachmentKey()]: (element: HTMLElement) => {
						element.getAnimations = getAnimations;
					},
				},
			});
			const indicator = screen.getByTestId("indicator");
			expect(indicator.query()).toBe(null);

			await userEvent.click(screen.getByText("Toggle"));

			await expect.poll(() => transitionFinished).toBe(true);
			expect(indicator.query()).not.toBe(null);
			expect(getAnimations).not.toHaveBeenCalled();
		});

		it("shows data-ending-style before it unmounts", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(EXIT_ANIMATION);
			const screen = await render(CheckboxIndicatorToggle, {
				indicator: { class: "animation-test-indicator" },
			});
			const indicator = screen.getByTestId("indicator");
			expect(indicator.query()).not.toBe(null);

			// A real click can wait a frame, long enough for the 1 ms animation to finish.
			dispatch(screen.getByText("Toggle"), "click");

			expect(indicator.element()).toHaveAttribute("data-ending-style");
			await expect.poll(() => indicator.query()).toBe(null);
		});

		// A MutationObserver sees every DOM update.
		it("unmounts every indicator in one update when their checkboxes uncheck together", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(EXIT_ANIMATION);
			const indicatorCounts: number[] = [];
			const screen = await render(CheckboxIndicatorToggle, {
				count: 10,
				indicator: { class: "animation-test-indicator" },
			});
			const observer = new MutationObserver(() => {
				indicatorCounts.push(document.querySelectorAll('[data-testid^="indicator-"]').length);
			});
			observer.observe(screen.container, { childList: true, subtree: true });

			try {
				await userEvent.click(screen.getByText("Toggle"));

				await expect.poll(() => screen.getByTestId("indicator-0").query()).toBe(null);
				expect(screen.getByTestId("indicator-9").query()).toBe(null);

				expect(indicatorCounts).toContain(0);
				expect(indicatorCounts.every((count) => count === 0 || count === 10)).toBe(true);
			} finally {
				observer.disconnect();
			}
		});
	});
});
