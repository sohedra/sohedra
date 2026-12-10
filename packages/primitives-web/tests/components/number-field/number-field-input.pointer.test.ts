// NumberField.Input under the mouse wheel: with `allowWheelScrub`, a vertical wheel over the focused
// input steps the value and keeps the page from scrolling; what it refuses, and what it reports.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { type Locator, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { pasteText } from "../../kit/kit-form.js";
import { holdKey, tabAway } from "../../kit/kit-keyboard.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

/** Renders the demo and returns its input. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, props);
	return { screen, input: screen.getByRole("textbox") };
}

/**
 * A wheel event with exact deltas, dispatched: the cases read sub-pixel noise on the other axis and
 * whether the event was canceled, which a real wheel neither sends nor reports. Returns `false`
 * when the field canceled it.
 */
function wheelWith(input: Locator, init: WheelEventInit): boolean {
	return dispatch(input, new WheelEvent("wheel", { bubbles: true, cancelable: true, ...init }));
}

describe("NumberField.Input", () => {
	describe("prop: allowWheelScrub", () => {
		it("doesn't step on the wheel while disabled", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({
				defaultValue: 5,
				allowWheelScrub: true,
				disabled: true,
				onValueChange,
			});
			await userEvent.wheel(input, { delta: { y: 1 } });
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("doesn't step on the wheel while read-only", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({
				defaultValue: 5,
				allowWheelScrub: true,
				readOnly: true,
				onValueChange,
			});
			// Focused, so the wheel's focus guard doesn't hide the read-only guard.
			await userEvent.click(input);

			await userEvent.wheel(input, { delta: { y: 1 } });
			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(input).toHaveValue("5");
		});

		it("steps the value with the mouse wheel", async () => {
			const { input } = await setup({ defaultValue: 5, allowWheelScrub: true });
			await userEvent.click(input);
			await userEvent.wheel(input, { delta: { y: 1 } });
			await expect.element(input).toHaveValue("4");
			await userEvent.wheel(input, { delta: { y: -1 } });
			await expect.element(input).toHaveValue("5");
		});

		it("doesn't step with the mouse wheel when `allowWheelScrub` is `false`", async () => {
			const { input } = await setup({ defaultValue: 5, allowWheelScrub: false });
			await userEvent.click(input);
			await userEvent.wheel(input, { delta: { y: 1 } });
			await expect.element(input).toHaveValue("5");
			await userEvent.wheel(input, { delta: { y: -5 } });
			await expect.element(input).toHaveValue("5");
		});

		it("doesn't step while pinch-zooming (ctrlKey)", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 5, allowWheelScrub: true, onValueChange });
			await userEvent.click(input);

			// A pinch arrives as a wheel event with ctrlKey; a real Control + wheel zooms the page.
			wheelWith(input, { deltaY: 1, ctrlKey: true });
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("doesn't step while the input isn't focused", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 5, allowWheelScrub: true, onValueChange });

			await userEvent.wheel(input, { delta: { y: 1 } });
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("doesn't step on a horizontal wheel, and lets it scroll the page", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				defaultValue: 5,
				allowWheelScrub: true,
				onValueChange,
				onValueCommitted,
			});
			await userEvent.click(input);

			expect(wheelWith(input, { deltaY: 0, deltaX: 100 })).toBe(true);
			expect(wheelWith(input, { deltaY: 0, deltaX: -100 })).toBe(true);
			// A precision touchpad sends sub-pixel noise on the other axis during a sideways swipe.
			expect(wheelWith(input, { deltaY: -0.5, deltaX: 100 })).toBe(true);
			expect(wheelWith(input, { deltaY: 0.5, deltaX: -100 })).toBe(true);
			// An event with no movement at all.
			expect(wheelWith(input, { deltaY: 0, deltaX: 0 })).toBe(true);

			await expect.element(input).toHaveValue("5");
			expect(onValueChange).not.toHaveBeenCalled();
			expect(onValueCommitted).not.toHaveBeenCalled();
		});

		it("steps on a vertical wheel that carries horizontal noise", async () => {
			const { input } = await setup({ defaultValue: 5, allowWheelScrub: true });
			await userEvent.click(input);

			// A canceled event is what keeps the page from scrolling away while the value steps.
			expect(wheelWith(input, { deltaY: 1, deltaX: -0.5 })).toBe(false);
			await expect.element(input).toHaveValue("4");

			expect(wheelWith(input, { deltaY: -1, deltaX: 0.5 })).toBe(false);
			await expect.element(input).toHaveValue("5");

			expect(wheelWith(input, { deltaY: 1 })).toBe(false);
			await expect.element(input).toHaveValue("4");
		});

		it("uses largeStep when Shift is held and the browser swaps the wheel's axis", async () => {
			const { input } = await setup({ defaultValue: 0, largeStep: 10, allowWheelScrub: true });
			await userEvent.click(input);

			// Chromium sends Shift + wheel as a horizontal event, so the horizontal delta carries the
			// direction: positive is "down", which steps the value down.
			expect(wheelWith(input, { deltaY: 0, deltaX: -100, shiftKey: true })).toBe(false);
			await expect.element(input).toHaveValue("10");

			expect(wheelWith(input, { deltaY: 0, deltaX: 100, shiftKey: true })).toBe(false);
			await expect.element(input).toHaveValue("0");

			// Noise on the other axis must not flip the direction of the same gesture, so here it
			// opposes the horizontal delta: the larger axis wins.
			expect(wheelWith(input, { deltaY: 0.5, deltaX: -100, shiftKey: true })).toBe(false);
			await expect.element(input).toHaveValue("10");

			expect(wheelWith(input, { deltaY: -0.5, deltaX: 100, shiftKey: true })).toBe(false);
			await expect.element(input).toHaveValue("0");
		});

		it("uses largeStep while Shift is held", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({
				defaultValue: 0,
				largeStep: 10,
				allowWheelScrub: true,
				onValueChange,
			});
			await userEvent.click(input);

			// Exact deltas: some engines turn Shift + wheel into a horizontal wheel of their own size.
			const shift = await holdKey("Shift");
			wheelWith(input, { deltaY: -1, shiftKey: true });
			await shift.release();
			expect(onValueChange.mock.lastCall?.[0]).toBe(10);
		});

		it("reports and commits each wheel step", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				defaultValue: 5,
				allowWheelScrub: true,
				onValueChange,
				onValueCommitted,
			});
			await userEvent.click(input);

			await userEvent.wheel(input, { delta: { y: 1 } });
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toBe(4);
			expect(onValueCommitted.mock.calls.length).toBe(1);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(4);
			expect(onValueCommitted.mock.lastCall?.[1].reason).toBe(REASONS.wheel);

			await userEvent.wheel(input, { delta: { y: -1 } });
			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.lastCall?.[0]).toBe(5);
			expect(onValueCommitted.mock.calls.length).toBe(2);
			expect(onValueCommitted.mock.lastCall?.[0]).toBe(5);

			// The blur commits nothing more: the wheel steps were committed already.
			await tabAway();
			expect(onValueCommitted.mock.calls.length).toBe(2);
		});

		it("commits nothing for a wheel step at the bound, which changes nothing", async () => {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();
			const { input } = await setup({
				defaultValue: 5,
				max: 5,
				allowWheelScrub: true,
				onValueChange,
				onValueCommitted,
			});
			await userEvent.click(input);

			await userEvent.wheel(input, { delta: { y: -1 } });

			expect(onValueChange).not.toHaveBeenCalled();
			expect(onValueCommitted).not.toHaveBeenCalled();
			await expect.element(input).toHaveValue("5");
		});

		it("shows the stepped value when the wheel follows a paste", async () => {
			const onValueChange = vi.fn();
			const { input } = await setup({ defaultValue: 10, allowWheelScrub: true, onValueChange });
			await userEvent.click(input);

			// The value is selected so the paste replaces it rather than going in at the caret.
			(input.element() as HTMLInputElement).select();
			pasteText(input, "20");

			await expect.element(input).toHaveValue("20");
			expect(onValueChange.mock.lastCall?.[0]).toBe(20);

			await userEvent.wheel(input, { delta: { y: -1 } });

			expect(onValueChange.mock.lastCall?.[0]).toBe(21);
			await expect.element(input).toHaveValue("21");
		});
	});
});
