// Where Select's popup sits: aligned with the trigger while the pointer or keys move through it or
// its item values are made anew, back at its start once its items are replaced, and placed by touch.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { moveOnto, touchPress } from "../../kit/kit-events.js";
import { nextFrame } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectInlineValues from "./fixtures/select-inline-values.svelte";
import SelectNearBottom from "./fixtures/select-near-bottom.svelte";

const trigger = () => page.getByRole("combobox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const named = (...values: string[]) => values.map((value) => ({ value, label: value }));
const forty = (group: string) => named(...Array.from({ length: 40 }, (_, i) => `${group}-${i}`));
const thirty = () =>
	Array.from({ length: 30 }, (_, index) => ({
		value: `Item ${index}`,
		label: `Item ${index}`,
		props: { style: "height: 30px" },
	}));

/** Two frames: past the popup's measuring and the placement that follows it. */
async function settleFrames() {
	await nextFrame();
	await nextFrame();
}

function popupGeometry() {
	const popup = page.getByTestId("popup").element();
	const rect = popup.getBoundingClientRect();
	return { top: rect.top, height: rect.height, scrollTop: popup.scrollTop };
}

describe("Select.Positioner", () => {
	describe("aligned with the trigger", () => {
		it("keeps its height when choosing an item makes every item's value anew", async () => {
			await render(SelectInlineValues, {
				ids: Array.from({ length: 60 }, (_, index) => `opt-${index}`),
				multiple: true,
				value: [{ id: "opt-30" }],
				style: "padding-top: 120px; padding-left: 32px",
			});
			await userEvent.click(page.getByTestId("trigger"));
			const positioner = page.getByTestId("positioner");
			await expect.element(positioner).toHaveAttribute("data-side", "none");
			await expect.poll(() => (positioner.element() as HTMLElement).style.height).not.toBe("");
			const height = (positioner.element() as HTMLElement).style.height;
			await expect.element(option("opt-30")).toHaveFocus();

			await userEvent.keyboard("{Enter}");
			await expect.element(option("opt-30")).toHaveAttribute("aria-selected", "false");

			expect((positioner.element() as HTMLElement).style.height).toBe(height);
		});

		it("doesn't move the popup or its list as the pointer highlights the edge items", async () => {
			await render(SelectDemo, {
				style: "padding-top: 240px",
				rootProps: { defaultValue: "Item 15" },
				triggerProps: { style: "height: 30px" },
				popupProps: { style: "max-height: 200px" },
				items: thirty(),
			});
			await userEvent.click(trigger());
			await expect.element(option("Item 15")).toHaveFocus();
			await settleFrames();
			const before = popupGeometry();
			const popupRect = page.getByTestId("popup").element().getBoundingClientRect();
			const options = page.getByRole("option").elements();
			const topEdgeItem = options.find(
				(item) => item.getBoundingClientRect().bottom > popupRect.top,
			)!;
			const bottomEdgeItem = options
				.filter((item) => item.getBoundingClientRect().top < popupRect.bottom)
				.at(-1)!;

			moveOnto(bottomEdgeItem);
			await expect.element(bottomEdgeItem).toHaveAttribute("data-highlighted");
			await settleFrames();
			expect(popupGeometry()).toEqual(before);

			moveOnto(topEdgeItem);
			await expect.element(topEdgeItem).toHaveAttribute("data-highlighted");
			await settleFrames();
			expect(popupGeometry()).toEqual(before);
		});

		it("grows the popup to keep the highlighted item in view as the keys move down", async () => {
			// An early selected item near the bottom of the viewport opens the popup short, so
			// navigating down has to grow it toward its max height.
			await render(SelectDemo, {
				style: "position: fixed; left: 20px; bottom: 160px",
				rootProps: { defaultValue: "Item 1" },
				triggerProps: { style: "height: 30px" },
				popupProps: { style: "max-height: 400px" },
				items: thirty(),
			});
			// A script's focus: a click on the trigger would open it with the pointer.
			(trigger().element() as HTMLElement).focus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("Item 1")).toHaveFocus();
			await settleFrames();
			const positioner = page.getByTestId("positioner").element();
			const initialHeight = positioner.getBoundingClientRect().height;

			function isInsidePopup(name: string) {
				const popupRect = page.getByTestId("popup").element().getBoundingClientRect();
				const itemRect = option(name).element().getBoundingClientRect();
				return itemRect.top >= popupRect.top - 1 && itemRect.bottom <= popupRect.bottom + 1;
			}

			async function navigate(from: number, to: number) {
				await userEvent.keyboard("{ArrowDown}".repeat(to - from));
				await expect.element(option(`Item ${to}`)).toHaveFocus();
				await settleFrames();
			}

			// While there is room to grow, the popup grows instead of scrolling its first items away.
			await navigate(1, 9);
			expect(positioner.getBoundingClientRect().height).toBeGreaterThan(initialHeight);
			expect(isInsidePopup("Item 0")).toBe(true);
			expect(isInsidePopup("Item 9")).toBe(true);

			await navigate(9, 25);
			expect(positioner.getBoundingClientRect().height).toBeGreaterThan(initialHeight + 100);
			expect(isInsidePopup("Item 25")).toBe(true);
		});

		describe("after its items are replaced", () => {
			const aligned = {
				style: "padding-top: 120px; padding-left: 32px",
				triggerProps: { style: "width: 160px; height: 36px" },
				popupProps: { style: "max-height: none; min-height: 100px" },
				placeholder: "Pick one",
				inPlace: true,
				items: forty("a"),
			};

			async function expectResetPosition() {
				const listbox = page.getByRole("listbox");
				await expect.element(listbox).toBeVisible();
				const positioner = page.getByTestId("positioner").element();
				const firstOption = option("b-0").element();
				await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
				await expect.poll(() => listbox.element().scrollTop).toBe(0);
				await expect
					.poll(() => firstOption.getBoundingClientRect().top)
					.toBeGreaterThanOrEqual(positioner.getBoundingClientRect().top);
			}

			it("opens at its start once the app resets the value and replaces the items", async () => {
				const screen = await render(SelectDemo, aligned);
				await userEvent.click(trigger());
				await userEvent.click(option("a-35"));
				await expect.element(trigger()).toHaveTextContent("a-35");

				await screen.rerender({ items: forty("b"), value: null });
				await userEvent.click(trigger());

				await expectResetPosition();
			});

			it.each([
				{ name: "value reset, option replacement, and controlled open", resetValue: true },
				{
					name: "a stale controlled value, option replacement, and controlled open",
					resetValue: false,
				},
			])("opens at its start when $name happen together", async ({ resetValue }) => {
				const screen = await render(SelectDemo, aligned);
				await userEvent.click(trigger());
				await userEvent.click(option("a-35"));
				await expect.element(trigger()).toHaveTextContent("a-35");

				await screen.rerender({
					items: forty("b"),
					...(resetValue ? { value: null } : {}),
					open: true,
				});

				await expectResetPosition();
			});
		});
	});

	describe("opened by touch", () => {
		it("keeps its touch placement while the popup animates closed", async ({ onTestFinished }) => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			onTestFinished(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});
			injectStyle(`
				@keyframes select-close-test { to { opacity: 0; } }
				.animation-test-popup[data-ending-style] { animation: select-close-test 100ms linear; }
			`);
			await render(SelectDemo, {
				style: "padding-top: 80px",
				popupProps: { class: "animation-test-popup" },
				items: [{ value: "item", label: "Item" }],
			});

			// No real input presses with a touch pointer: the touch presses are dispatched.
			touchPress(trigger());
			const popup = page.getByRole("listbox");
			await expect.element(popup).toBeVisible();
			const positioner = page.getByTestId("positioner").element();
			await expect.poll(() => getComputedStyle(positioner).position).toBe("absolute");

			touchPress(trigger());

			await expect.element(popup).toHaveAttribute("data-ending-style");
			expect(getComputedStyle(positioner).position).toBe("absolute");
		});

		it("is placed again before it shows once a touch reopens it", async ({ onTestFinished }) => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			onTestFinished(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});
			injectStyle(`
				@keyframes select-reopen-test { to { opacity: 0; transform: scale(0.9); } }
				.reopen-test-popup { width: 120px; transition: transform 150ms, opacity 150ms; }
				.reopen-test-popup[data-starting-style],
				.reopen-test-popup[data-ending-style] { animation: select-reopen-test 20ms linear; }
				.reopen-test-list { max-height: var(--available-height); overflow-y: auto; }
			`);
			const onOpenChangeComplete = vi.fn();
			await render(SelectNearBottom, { onOpenChangeComplete });
			const triggerElement = trigger().element();
			const outside = page.getByRole("button", { name: "Outside" });
			const positioner = page.getByTestId("positioner");
			await expect
				.poll(() =>
					Math.abs(
						document.documentElement.clientHeight -
							triggerElement.getBoundingClientRect().bottom -
							100,
					),
				)
				.toBeLessThanOrEqual(1);

			// No real input presses with a touch pointer: the touch presses are dispatched.
			touchPress(trigger());
			await expect.poll(() => page.getByRole("listbox").query()).not.toBe(null);
			await expect.element(positioner).toHaveAttribute("data-side", "top");

			touchPress(outside);
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			await expect
				.poll(() => onOpenChangeComplete.mock.calls.some(([value]) => value === false))
				.toBe(true);
			await expect.poll(() => (positioner.element() as HTMLElement).style.opacity).toBe("0");

			touchPress(trigger());

			await expect.poll(() => (positioner.element() as HTMLElement).style.opacity).not.toBe("0");
			await expect.element(positioner).toHaveAttribute("data-side", "top");
			expect(page.getByRole("listbox").element().getBoundingClientRect().height).toBeGreaterThan(
				200,
			);
		});
	});
});
