// NavigationMenu.Root opening by click and touch, switching items, its value (`defaultValue`, `value`,
// `onValueChange`) and disabled triggers. Under fake time, as the hover cases around it are.
import { NAVIGATION_MENU_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/navigation-menu";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import { mockBoundingClientRect } from "../../kit/kit-measure.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import NavigationMenuDemo from "./fixtures/navigation-menu-demo.svelte";
import NavigationMenuSingle from "./fixtures/navigation-menu-single.svelte";

describe("NavigationMenu.Root", () => {
	useFakeTime();

	describe("interactions", () => {
		it("opens on click with mouse input", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});

		it.each([
			["horizontal", "right", "left"],
			["vertical", "down", "up"],
		] as const)(
			"reports %s activation direction when switching in either direction",
			async (orientation, forwardDirection, backwardDirection) => {
				await render(NavigationMenuDemo, { orientation });
				const trigger1 = page.getByTestId("trigger-1").element();
				const trigger2 = page.getByTestId("trigger-2").element();

				if (orientation === "horizontal") {
					mockBoundingClientRect(trigger1, { x: 0, y: 0, width: 80, height: 32 });
					mockBoundingClientRect(trigger2, { x: 120, y: 0, width: 80, height: 32 });
				} else {
					mockBoundingClientRect(trigger1, { x: 0, y: 0, width: 80, height: 32 });
					mockBoundingClientRect(trigger2, { x: 0, y: 80, width: 80, height: 32 });
				}

				dispatch(trigger1, "click");
				await settle();

				dispatch(trigger2, "click");
				await settle();

				expect(page.getByTestId("popup-2").element()).toHaveAttribute(
					"data-activation-direction",
					forwardDirection,
				);

				dispatch(trigger1, "click");
				await settle();

				expect(page.getByTestId("popup-1").element()).toHaveAttribute(
					"data-activation-direction",
					backwardDirection,
				);
			},
		);

		it("opens on click with touch input", async () => {
			await render(NavigationMenuDemo);
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "pointerdown", { pointerType: "touch" });
			dispatch(trigger, "pointerup", { pointerType: "touch" });
			dispatch(trigger, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});

		it("does not close menu when clicking a different trigger with mouse", async () => {
			await render(NavigationMenuDemo);
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();

			dispatch(trigger1, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "true");

			dispatch(trigger2, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-2").query()).not.toBe(null);
			expect(trigger2).toHaveAttribute("aria-expanded", "true");
		});

		it("does not close menu when clicking a different trigger on touch", async () => {
			await render(NavigationMenuDemo);
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();

			dispatch(trigger1, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).not.toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "true");

			dispatch(trigger2, "pointerdown", { pointerType: "touch" });
			dispatch(trigger2, "pointerup", { pointerType: "touch" });
			dispatch(trigger2, "click");
			await settle();

			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-2").query()).not.toBe(null);
			expect(trigger2).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("prop: defaultValue", () => {
		it("should respect defaultValue", async () => {
			await render(NavigationMenuDemo, { defaultValue: "item-1" });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("prop: onValueChange", () => {
		it("should call onValueChange when value changes", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuDemo, { onValueChange });
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();

			dispatch(trigger1, "click");
			await settle();
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toBe("item-1");

			dispatch(trigger2, "click");
			await settle();
			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.lastCall?.[0]).toBe("item-2");
		});

		it("reports no trigger when Escape closes the menu", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuDemo, { onValueChange });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "click");
			await settle();
			expect(onValueChange.mock.lastCall?.[0]).toBe("item-1");

			dispatch(trigger, "keydown", { key: "Escape" });
			await settle();

			expect(onValueChange.mock.lastCall?.[0]).toBe(null);
			expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ reason: "escape-key" });
			expect(onValueChange.mock.lastCall?.[1].trigger).toBeUndefined();
		});

		it("does not open when onValueChange cancels the interaction", async () => {
			const onValueChange = vi.fn((_nextValue, eventDetails: { cancel: () => void }) => {
				eventDetails.cancel();
			});
			await render(NavigationMenuDemo, { onValueChange });

			dispatch(page.getByTestId("trigger-1"), "click");
			await settle();

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(page.getByTestId("trigger-1").element()).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-1").query()).toBe(null);
		});

		it("does not emit a duplicate onValueChange when switching items via keyboard", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuDemo, { onValueChange });
			const trigger1 = page.getByTestId("trigger-1").element();
			const trigger2 = page.getByTestId("trigger-2").element();

			await userEvent.click(trigger1);
			await settle();
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toBe("item-1");

			focusVisibly(trigger1);

			await settle();
			await userEvent.keyboard("{ArrowRight}");
			await settle();
			expect(trigger2).toHaveFocus();
			expect(onValueChange.mock.calls.filter((call) => call[0] === "item-2")).toHaveLength(0);

			await userEvent.keyboard("{ArrowDown}");
			await settle();

			expect(onValueChange.mock.calls.filter((call) => call[0] === "item-2")).toHaveLength(1);
			expect(trigger2).toHaveAttribute("aria-expanded", "true");
		});

		it.each([
			["0", 0],
			["empty string", ""],
			["false", false],
		] as const)(
			"treats a falsy item value (%s) as a valid open value",
			async (_label, itemValue) => {
				const onValueChange = vi.fn();
				await render(NavigationMenuSingle, { variant: "falsy", itemValue, onValueChange });

				const trigger = page.getByTestId("trigger-0").element();

				dispatch(trigger, "click");
				await settle();

				expect(onValueChange.mock.calls.length).toBe(1);
				expect(onValueChange.mock.lastCall?.[0]).toBe(itemValue);
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(page.getByTestId("popup-0").query()).not.toBe(null);
			},
		);

		it("should be controlled by value prop", async () => {
			const view = await render(NavigationMenuDemo, { value: "item-1" });

			let trigger1 = page.getByTestId("trigger-1").element();
			dispatch(trigger1, "mouseenter");
			dispatch(trigger1, "mousemove");
			await rest(OPEN_DELAY);
			expect(trigger1).toHaveAttribute("aria-expanded", "true");

			await view.rerender({ value: "item-2" });

			const trigger2 = page.getByTestId("trigger-2").element();
			dispatch(trigger1, "mouseleave");
			dispatch(trigger2, "mouseenter");
			dispatch(trigger2, "mousemove");
			await settle();

			trigger1 = page.getByTestId("trigger-1").element();
			expect(trigger1).toHaveAttribute("aria-expanded", "false");
			expect(trigger2).toHaveAttribute("aria-expanded", "true");
		});
	});

	describe("prop: disabled", () => {
		it("does not open on hover when the trigger is disabled", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuDemo, { disabledTrigger: true, onValueChange });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");
			await rest(OPEN_DELAY);

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("does not open on click when the trigger is disabled", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuDemo, { disabledTrigger: true, onValueChange });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "click");
			await settle();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("does not open on touch when the trigger is disabled", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuDemo, { disabledTrigger: true, onValueChange });
			const trigger = page.getByTestId("trigger-1").element();

			dispatch(trigger, "pointerdown", { pointerType: "touch" });
			dispatch(trigger, "pointerup", { pointerType: "touch" });
			dispatch(trigger, "click");
			await settle();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("does not open via keyboard when the trigger is disabled", async () => {
			const onValueChange = vi.fn();
			await render(NavigationMenuDemo, { disabledTrigger: true, onValueChange });
			const trigger = page.getByTestId("trigger-1").element();

			focusVisibly(trigger);

			await settle();
			await userEvent.keyboard("{ArrowDown}");
			await settle();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByTestId("popup-1").query()).toBe(null);
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});
});
