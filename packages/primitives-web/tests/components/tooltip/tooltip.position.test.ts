// Tooltip following the cursor along its trigger (`trackCursorAxis`): on the first delayed hover,
// after tracking is turned off, and after closing and opening again. The real pointer moves to the
// points the cases measure.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { away } from "../../kit/kit-hover.js";
import TooltipWideTrigger from "./fixtures/tooltip-wide-trigger.svelte";

const trigger = () => page.getByRole("button", { name: "Trigger" });

/** The positioner's horizontal center. */
async function positionerCenterX() {
	const rect = (await page.getByTestId("positioner").findElement()).getBoundingClientRect();
	return rect.left + rect.width / 2;
}

/** The real pointer over the trigger, `x` px from its left edge and 20 px from its top. */
function hoverAt(x: number) {
	return userEvent.hover(trigger(), { position: { x, y: 20 } });
}

describe("Tooltip.Root with trackCursorAxis", () => {
	it("tracks the cursor on the first delayed hover when trackCursorAxis is x", async () => {
		await render(TooltipWideTrigger, { trackCursorAxis: "x" });
		const triggerRect = trigger().element().getBoundingClientRect();
		const cursorX = triggerRect.left + 240;

		await hoverAt(240);

		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - cursorX))
			.toBeLessThanOrEqual(2);
	});

	it("stops tracking the cursor after trackCursorAxis is disabled while closed", async () => {
		await render(TooltipWideTrigger, { trackCursorAxis: "x", disableButton: true });
		const triggerRect = trigger().element().getBoundingClientRect();
		const cursorX = triggerRect.left + 240;

		await hoverAt(240);

		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - cursorX))
			.toBeLessThanOrEqual(2);

		await away();
		await expect.poll(() => page.getByTestId("positioner").query()).toBe(null);

		await userEvent.click(page.getByRole("button", { name: "Disable tracking" }));

		await hoverAt(240);

		const triggerCenterX = triggerRect.left + triggerRect.width / 2;
		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - triggerCenterX))
			.toBeLessThanOrEqual(2);
	});

	it("updates the tracked cursor position after closing and reopening", async () => {
		await render(TooltipWideTrigger, { trackCursorAxis: "x" });
		const triggerRect = trigger().element().getBoundingClientRect();

		await hoverAt(240);

		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - (triggerRect.left + 240)))
			.toBeLessThanOrEqual(2);

		await away();
		await expect.poll(() => page.getByTestId("positioner").query()).toBe(null);

		await hoverAt(60);

		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - (triggerRect.left + 60)))
			.toBeLessThanOrEqual(2);
	});
});
