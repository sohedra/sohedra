// Tooltip's transitions: the instant type it shows (`data-instant`) for a focus, a hover and an
// opening from outside, and the transitions of two tooltips in one Provider handing over.
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipProviderGroup from "./fixtures/tooltip-provider-group.svelte";

const popup = () => page.getByTestId("popup");
const trigger = () => page.getByRole("button", { name: "Toggle" }).element() as HTMLElement;
const pair = { names: ["First", "Second"], triggerDelay: 0, popupClass: "tooltip" };

describe("Tooltip transitions", () => {
	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("with $name", ({ variant }) => {
		// A focus opens a tooltip only while it is `:focus-visible`: after a key, not a click.
		it("marks the popup as instant when opened by focus, but not when opened by hover", async () => {
			await userEvent.keyboard("{Escape}");
			await render(TooltipDemo, { variant, triggerProps: { delay: 0, closeDelay: 0 } });

			trigger().focus();
			await settle();

			expect(popup().element()).toHaveAttribute("data-instant", "focus");

			trigger().blur();
			await expect.poll(() => popup().query()).toBe(null);

			await userEvent.hover(trigger());

			await expect.poll(() => popup().query()).not.toBe(null);

			expect(popup().element()).not.toHaveAttribute("data-instant");
		});

		it("shows no instant type when opened through the open prop after an Escape close", async () => {
			await userEvent.keyboard("{Escape}");
			const screen = await render(TooltipDemo, {
				variant,
				open: false,
				triggerProps: { delay: 0, closeDelay: 0 },
			});

			trigger().focus();
			await settle();
			expect(popup().element()).toHaveAttribute("data-instant", "focus");

			await userEvent.keyboard("{Escape}");
			await expect.poll(() => popup().query()).toBe(null);

			// Any value `data-instant` takes from here on: a first render with the type the close
			// stored would leave one.
			const changes: (string | null)[] = [];
			const observer = new MutationObserver((records) => {
				records.forEach((record) => changes.push(record.oldValue));
			});
			observer.observe(document.body, {
				subtree: true,
				attributes: true,
				attributeFilter: ["data-instant"],
				attributeOldValue: true,
			});
			onTestFinished(() => observer.disconnect());

			await screen.rerender({ open: true });
			await expect.poll(() => popup().query()).not.toBe(null);

			expect(popup().element()).not.toHaveAttribute("data-instant");
			expect(changes).toEqual([]);
		});

		describe("with animations", () => {
			it("toggles instant animations for adjacent tooltips only while opening", async () => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

				// A long transition keeps the exit running until the final assertion, even on slow runs.
				injectStyle(`
					.tooltip {
						transition: opacity 10s;
					}
					.tooltip[data-starting-style],
					.tooltip[data-ending-style] {
						opacity: 0;
					}

					.tooltip[data-instant] {
						transition: none;
					}
				`);

				await render(TooltipProviderGroup, pair);

				await userEvent.hover(page.getByTestId("trigger-First"));

				const firstPopup = await page.getByTestId("popup-First").findElement();
				expect(firstPopup.dataset.instant).toBe(undefined);

				await userEvent.hover(page.getByTestId("trigger-Second"));

				const secondPopup = await page.getByTestId("popup-Second").findElement();

				await vi.waitFor(() => {
					expect(secondPopup.dataset.instant).toBe("delay");
				});
				expect(secondPopup.getAnimations().length).toBe(0);
				// Closing from the starting style would exit from `opacity: 0` and never start a
				// transition.
				await vi.waitFor(() => {
					expect(secondPopup).not.toHaveAttribute("data-starting-style");
				});

				await userEvent.unhover(page.getByTestId("trigger-Second"));

				await vi.waitFor(() => {
					expect(secondPopup.dataset.endingStyle).toBe("");
				});
				expect(secondPopup.dataset.instant).toBe(undefined);
				expect(secondPopup.getAnimations().length).toBe(1);
			});

			it("unmounts an exiting tooltip when another tooltip opens", async () => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

				injectStyle(`
					.tooltip[data-ending-style] {
						transition: opacity 10s;
						opacity: 0;
					}

					.tooltip[data-instant] {
						transition: none;
					}
				`);

				await render(TooltipProviderGroup, { ...pair, providerProps: { timeout: 30000 } });

				await userEvent.hover(page.getByTestId("trigger-First"));

				const firstPopup = await page.getByTestId("popup-First").findElement();

				await userEvent.unhover(page.getByTestId("trigger-First"));

				await vi.waitFor(() => {
					expect(firstPopup.getAnimations().length).toBe(1);
				});

				await userEvent.hover(page.getByTestId("trigger-Second"));
				await page.getByTestId("popup-Second").findElement();

				await vi.waitFor(() => {
					expect(page.getByTestId("popup-First").query()).toBe(null);
				});
			});

			it("removes the inline opacity: 0 before user CSS transitions run", async () => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

				// The inline opacity: 0 set before positioning goes before CSS transitions start, so it
				// starts no opacity transition.
				injectStyle(`
					.tooltip {
						transition: opacity 200ms;
						opacity: 1;
					}
				`);

				await render(TooltipDemo, {
					trigger: "Trigger",
					triggerProps: { delay: 0 },
					popupProps: { class: "tooltip" },
				});

				await userEvent.hover(page.getByTestId("trigger"));

				const shown = await popup().findElement();

				// Opacity is 1 at once, with no opacity transition running.
				await vi.waitFor(() => {
					const opacityAnimations = shown
						.getAnimations()
						.filter((a) => (a as CSSTransition).transitionProperty === "opacity");
					expect({
						opacity: Number(getComputedStyle(shown).opacity),
						opacityAnimationCount: opacityAnimations.length,
					}).toEqual({ opacity: 1, opacityAnimationCount: 0 });
				});
			});
		});
	});
});
