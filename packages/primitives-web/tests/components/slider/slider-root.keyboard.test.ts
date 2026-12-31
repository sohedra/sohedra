// Slider's keys: arrows, Shift, Page Up and Down, Home and End in each direction and orientation,
// a range's neighbours, a value off the step corrected by a key, and the minimum steps a key keeps
// between a range's values.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { tabTo } from "../../kit/kit-keyboard.js";
import SliderDemo from "./fixtures/slider-demo.svelte";
import SliderInToolbar from "./fixtures/slider-in-toolbar.svelte";

const ARROW_RIGHT = "ArrowRight";
const ARROW_LEFT = "ArrowLeft";
const ARROW_UP = "ArrowUp";
const ARROW_DOWN = "ArrowDown";
const HOME = "Home";
const END = "End";

describe("Slider.Root", () => {
	describe("keyboard interactions", () => {
		const keyboardCases: Array<{
			direction: "ltr" | "rtl";
			orientation: "horizontal" | "vertical";
			decrementKeys: string[];
			incrementKeys: string[];
		}> = [
			{
				direction: "ltr",
				orientation: "horizontal",
				decrementKeys: [ARROW_LEFT, ARROW_DOWN],
				incrementKeys: [ARROW_RIGHT, ARROW_UP],
			},
			{
				direction: "ltr",
				orientation: "vertical",
				decrementKeys: [ARROW_LEFT, ARROW_DOWN],
				incrementKeys: [ARROW_RIGHT, ARROW_UP],
			},
			{
				direction: "rtl",
				orientation: "horizontal",
				decrementKeys: [ARROW_RIGHT, ARROW_DOWN],
				incrementKeys: [ARROW_LEFT, ARROW_UP],
			},
			{
				direction: "rtl",
				orientation: "vertical",
				decrementKeys: [ARROW_RIGHT, ARROW_DOWN],
				incrementKeys: [ARROW_LEFT, ARROW_UP],
			},
		];

		describe.each(keyboardCases)(
			"$direction, orientation: $orientation",
			({ direction, orientation, decrementKeys, incrementKeys }) => {
				/** Renders the single-thumb tree, tabs to the thumb and returns the input and `user`. */
				async function setup(props: Record<string, unknown>) {
					const handleValueChange = vi.fn();
					const screen = await render(SliderDemo, {
						direction,
						orientation,
						onValueChange: handleValueChange,
						...props,
					});

					const input = screen.getByRole("slider").element();

					tabTo(input);
					await expect.element(input).toHaveFocus();

					return { input, handleValueChange };
				}

				describe.each(decrementKeys.map((key) => ({ key })))("key: $key", ({ key }) => {
					it("decrements the value", async () => {
						const { input, handleValueChange } = await setup({ defaultValue: 20 });

						await userEvent.keyboard(`[${key}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(19);
						await expect.element(input).toHaveAttribute("aria-valuenow", "19");
					});

					it("decrements the value by largeStep when Shift is pressed", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 10,
						});

						await userEvent.keyboard(`{Shift>}{${key}}`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(10);
						await expect.element(input).toHaveAttribute("aria-valuenow", "10");
					});

					it("stops at min when decrementing while Shift is pressed", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 10,
							min: 15,
						});

						await userEvent.keyboard(`{Shift>}{${key}}`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(15);
						await expect.element(input).toHaveAttribute("aria-valuenow", "15");
					});
				});

				describe.each(incrementKeys.map((key) => ({ key })))("key: $key", ({ key }) => {
					it("increments the value", async () => {
						const { input, handleValueChange } = await setup({ defaultValue: 20 });

						await userEvent.keyboard(`[${key}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(21);
						await expect.element(input).toHaveAttribute("aria-valuenow", "21");
					});

					it("rounds fractional values to the configured step", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 0.2,
							min: 0,
							max: 1,
							step: 0.1,
						});

						await userEvent.keyboard(`[${key}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(0.3);
						await expect.element(input).toHaveAttribute("aria-valuenow", "0.3");
					});

					it("increments the value by largeStep when Shift is pressed", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 10,
						});

						await userEvent.keyboard(`{Shift>}{${key}}`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(30);
						await expect.element(input).toHaveAttribute("aria-valuenow", "30");
					});

					it("stops at max when incrementing while Shift is pressed", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 10,
							max: 21,
						});

						await userEvent.keyboard(`{Shift>}{${key}}`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(21);
						await expect.element(input).toHaveAttribute("aria-valuenow", "21");
					});
				});

				describe("key: End", () => {
					it("sets value to max in a single value slider", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							max: 77,
						});

						await userEvent.keyboard(`[${END}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(77);
						await expect.element(input).toHaveAttribute("aria-valuenow", "77");
					});

					it("sets value to the maximum possible value in a range slider", async () => {
						const handleValueChange = vi.fn();
						// A range with no orientation set: the horizontal default.
						const screen = await render(SliderDemo, {
							direction,
							thumbs: 2,
							defaultValue: [20, 50],
							max: 77,
							onValueChange: handleValueChange,
						});

						const [input1, input2] = screen.getByRole("slider").elements() as [
							HTMLElement,
							HTMLElement,
						];

						tabTo(input1!);
						await expect.element(input1).toHaveFocus();

						await userEvent.keyboard(`[${END}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual([50, 50]);
						await userEvent.keyboard(`[${END}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);

						tabTo(input2!);
						await expect.element(input2).toHaveFocus();

						await userEvent.keyboard(`[${END}]`);
						expect(handleValueChange.mock.calls.length).toBe(2);
						expect(handleValueChange.mock.calls[1]![0]).toEqual([50, 77]);
					});
				});

				describe("key: Home", () => {
					it("sets value to min in a single value slider", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							min: 17,
						});

						await userEvent.keyboard(`[${HOME}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(17);
						await expect.element(input).toHaveAttribute("aria-valuenow", "17");
					});

					it("sets value to the minimum possible value in a range slider", async () => {
						const handleValueChange = vi.fn();
						const screen = await render(SliderDemo, {
							direction,
							thumbs: 2,
							defaultValue: [20, 50],
							min: 7,
							onValueChange: handleValueChange,
						});

						const [input1, input2] = screen.getByRole("slider").elements() as [
							HTMLElement,
							HTMLElement,
						];

						tabTo(input1!);
						tabTo(input2!);
						await expect.element(input2).toHaveFocus();

						await userEvent.keyboard(`[${HOME}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual([20, 20]);
						await userEvent.keyboard(`[${HOME}]`);
						expect(handleValueChange.mock.calls.length).toBe(1);

						tabTo(input1!);
						await expect.element(input1).toHaveFocus();

						await userEvent.keyboard(`[${HOME}]`);
						expect(handleValueChange.mock.calls.length).toBe(2);
						expect(handleValueChange.mock.calls[1]![0]).toEqual([7, 20]);
					});
				});

				describe("key: PageUp", () => {
					it("increments the value by largeStep", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 5,
						});

						await userEvent.keyboard("[PageUp]");
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(25);
						await expect.element(input).toHaveAttribute("aria-valuenow", "25");
					});

					it("preserves largeStep increments when step uses a different grid", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							step: 2,
							largeStep: 5,
						});

						await userEvent.keyboard("[PageUp]");
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(25);
						await expect.element(input).toHaveAttribute("aria-valuenow", "25");
					});

					it("does not exceed max", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 5,
							max: 21,
						});

						await userEvent.keyboard("[PageUp]");
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(21);
						await expect.element(input).toHaveAttribute("aria-valuenow", "21");
					});
				});

				describe("key: PageDown", () => {
					it("decrements the value by largeStep", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 5,
						});

						await userEvent.keyboard("[PageDown]");
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(15);
						await expect.element(input).toHaveAttribute("aria-valuenow", "15");
					});

					it("does not go below min", async () => {
						const { input, handleValueChange } = await setup({
							defaultValue: 20,
							largeStep: 5,
							min: 17,
						});

						await userEvent.keyboard("[PageDown]");
						expect(handleValueChange.mock.calls.length).toBe(1);
						expect(handleValueChange.mock.calls[0]![0]).toEqual(17);
						await expect.element(input).toHaveAttribute("aria-valuenow", "17");
					});
				});
			},
		);

		it("keypresses should correct invalid values", async () => {
			// The demo binds `value`, so each change comes back as the new value.
			const screen = await render(SliderDemo, { value: 5.4698, min: 0, max: 10, step: 1 });

			const input = screen.getByRole("slider").element();

			await expect.element(input).toHaveAttribute("aria-valuenow", "5.4698");
			tabTo(input);
			await expect.element(input).toHaveFocus();
			await userEvent.keyboard(`[${ARROW_RIGHT}]`);
			await expect.element(input).toHaveAttribute("aria-valuenow", "6");
		});
	});

	describe("prop: minStepsBetweenValues", () => {
		it("should enforce a minimum difference between range slider values", async () => {
			const handleValueChange = vi.fn();

			await render(SliderDemo, {
				withValue: true,
				thumbs: 2,
				onValueChange: handleValueChange,
				defaultValue: [44, 50],
				step: 2,
				minStepsBetweenValues: 2,
			});

			tabTo(page.getByRole("slider").elements()[0]!);

			await userEvent.keyboard("[ArrowUp]");
			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toEqual([46, 50]);
			await userEvent.keyboard("[ArrowUp]");
			expect(handleValueChange.mock.calls.length).toBe(1);

			tabTo(page.getByRole("slider").elements()[1]!);

			await userEvent.keyboard("[ArrowUp]");
			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[1]![0]).toEqual([46, 52]);
			await userEvent.keyboard("[ArrowDown]");
			await userEvent.keyboard("[ArrowDown]");
			expect(handleValueChange.mock.calls.length).toBe(3);
			expect(handleValueChange.mock.calls[2]![0]).toEqual([46, 50]);
		});
	});

	describe("modifiers", () => {
		it.each(["ctrlKey", "metaKey"] as const)(
			"steps with an arrow while %s is held",
			async (modifier) => {
				const handleValueChange = vi.fn();
				const screen = await render(SliderDemo, {
					defaultValue: 20,
					onValueChange: handleValueChange,
				});
				const input = screen.getByRole("slider").element();
				tabTo(input);
				// Dispatched: WebKit takes Control or Meta with an arrow as a browser shortcut.
				dispatch(input, "keydown", { key: ARROW_RIGHT, [modifier]: true });
				expect(handleValueChange.mock.calls.map(([value]) => value)).toEqual([21]);
			},
		);
	});

	describe("inside a toolbar", () => {
		async function setup() {
			const handleToolbarKeyDown = vi.fn();
			const handleValueChange = vi.fn();
			const screen = await render(SliderInToolbar, {
				onkeydown: handleToolbarKeyDown,
				onValueChange: handleValueChange,
			});
			const input = screen.getByRole("slider").element();
			tabTo(input);
			await expect.element(input).toHaveFocus();
			return { input, handleToolbarKeyDown, handleValueChange };
		}

		it("keeps an arrow, Home and End from the toolbar", async () => {
			const { input, handleToolbarKeyDown, handleValueChange } = await setup();
			await userEvent.keyboard(`[${ARROW_RIGHT}]`);
			await userEvent.keyboard(`[${END}]`);
			await userEvent.keyboard(`[${HOME}]`);
			await settle();
			expect(input).toHaveFocus();
			expect(handleValueChange.mock.calls.map(([value]) => value)).toEqual([21, 100, 0]);
			expect(handleToolbarKeyDown).not.toHaveBeenCalled();
		});

		it("lets Page Up reach the toolbar", async () => {
			const { input, handleToolbarKeyDown, handleValueChange } = await setup();
			await userEvent.keyboard("[PageUp]");
			await settle();
			expect(input).toHaveFocus();
			expect(handleValueChange.mock.calls.map(([value]) => value)).toEqual([30]);
			expect(handleToolbarKeyDown.mock.calls.map(([event]) => event.key)).toEqual(["PageUp"]);
		});
	});
});
