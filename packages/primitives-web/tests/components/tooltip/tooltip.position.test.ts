// Tooltip following the cursor along its trigger (`trackCursorAxis`): on the first delayed hover,
// after tracking is turned off, after closing and opening again, and when the app opens it. The
// pointer moves to the points the cases measure (sent where the app's buttons must not be hovered).
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { away } from "../../kit/kit-hover.js";
import TooltipCursorControlled from "./fixtures/tooltip-cursor-controlled.svelte";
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

describe("Tooltip.Root with trackCursorAxis, opened and closed by the app", () => {
	const positioner = () => page.getByTestId("positioner");

	/** The pointer onto the trigger, `x` px from its left edge; returns the cursor's page x. */
	function pointAt(x: number) {
		const rect = trigger().element().getBoundingClientRect();
		const init = { clientX: rect.left + x, clientY: rect.top + 20 };
		dispatch(trigger(), "pointerdown", { pointerType: "mouse", ...init });
		dispatch(trigger(), "mouseenter", init);
		dispatch(trigger(), "mousemove", init);
		return init.clientX;
	}

	/** A click on the app's button `name`, without the pointer moving there. */
	function clickButton(name: string) {
		dispatch(page.getByRole("button", { name }), "click");
	}

	it("anchors an opening without a pointer to the last cursor position", async () => {
		await render(TooltipCursorControlled);
		const cursorX = pointAt(240);
		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - cursorX))
			.toBeLessThanOrEqual(2);

		clickButton("Close");
		await expect.element(positioner()).not.toBeInTheDocument();

		clickButton("Open");
		await expect.element(positioner()).toBeInTheDocument();

		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - cursorX))
			.toBeLessThanOrEqual(2);
	});

	it("keeps following the cursor while a kept-mounted tooltip is closed", async () => {
		await render(TooltipCursorControlled, { keepMounted: true });
		const firstX = pointAt(240);
		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - firstX))
			.toBeLessThanOrEqual(2);

		clickButton("Close");
		await expect.element(positioner()).not.toHaveAttribute("data-open");

		const rect = trigger().element().getBoundingClientRect();
		const secondX = rect.left + 60;
		dispatch(document.body, "mousemove", { clientX: secondX, clientY: rect.top + 20 });

		clickButton("Open");
		await expect.element(positioner()).toHaveAttribute("data-open");

		await expect
			.poll(async () => Math.abs((await positionerCenterX()) - secondX))
			.toBeLessThanOrEqual(2);
	});
});
