// Tooltips whose triggers sit inside another tooltip's trigger: the outer one stays closed over a
// nested trigger and opens again from its own area. Fake time: the pointer's events are sent at
// the points and times each case counts, which a real move would advance by its own fake time.
import { TOOLTIP_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/tooltip";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipNestedControlledReopen from "./fixtures/tooltip-nested-controlled-reopen.svelte";
import TooltipNestedDetached from "./fixtures/tooltip-nested-detached.svelte";
import TooltipNestedSiblings from "./fixtures/tooltip-nested-siblings.svelte";
import TooltipNestedThreeLevels from "./fixtures/tooltip-nested-three-levels.svelte";
import TooltipNested from "./fixtures/tooltip-nested.svelte";

describe("Tooltip nested in a trigger", () => {
	useFakeTime();

	// A focus opens a tooltip only while it is `:focus-visible`: after a key, not a click.
	beforeEach(async () => {
		await userEvent.keyboard("{Escape}");
	});

	it("does not open the outer tooltip when hovering over a nested tooltip trigger", async () => {
		await render(TooltipNested);

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(innerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mousemove", { clientX: 10, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("inner-popup").element()).not.toBe(null);
		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("does not open the outer tooltip when moving between sibling nested triggers", async () => {
		await render(TooltipNestedSiblings);

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerATrigger = page.getByTestId("inner-a-trigger").element();
		const innerBTrigger = page.getByTestId("inner-b-trigger").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerATrigger, "pointerenter", { pointerType: "mouse", clientX: 30, clientY: 10 });
		dispatch(innerATrigger, "mouseenter");
		dispatch(innerATrigger, "mouseover");
		dispatch(innerATrigger, "mousemove", { clientX: 30, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("inner-a-popup").element()).not.toBe(null);
		expect(page.getByTestId("inner-b-popup").query()).toBe(null);
		expect(page.getByTestId("outer-popup").query()).toBe(null);

		dispatch(innerATrigger, "mouseout", { relatedTarget: innerBTrigger });
		dispatch(innerBTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerBTrigger, "mouseenter");
		dispatch(innerBTrigger, "mouseover");
		dispatch(innerBTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("inner-a-popup").query()).toBe(null);
		expect(page.getByTestId("inner-b-popup").element()).not.toBe(null);
		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("does not open ancestor tooltips when hovering over a third-level nested trigger", async () => {
		await render(TooltipNestedThreeLevels);

		const grandparentTrigger = page.getByTestId("grandparent-trigger").element();
		const parentTrigger = page.getByTestId("parent-trigger").element();
		const childTrigger = page.getByTestId("child-trigger").element();

		dispatch(grandparentTrigger, "pointerenter", {
			pointerType: "mouse",
			clientX: 10,
			clientY: 10,
		});
		dispatch(grandparentTrigger, "mouseenter");
		dispatch(parentTrigger, "pointerenter", { pointerType: "mouse", clientX: 30, clientY: 10 });
		dispatch(parentTrigger, "mouseenter");
		dispatch(childTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(childTrigger, "mouseenter");
		dispatch(childTrigger, "mouseover");
		dispatch(childTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("child-popup").element()).not.toBe(null);
		expect(page.getByTestId("parent-popup").query()).toBe(null);
		expect(page.getByTestId("grandparent-popup").query()).toBe(null);
	});

	it("opens the outer tooltip when moving from a nested trigger to the parent area with zero delay", async () => {
		await render(TooltipNested, { outerArea: true, outerTriggerProps: { delay: 0 } });

		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		dispatch(innerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(innerTrigger, "pointerenter", { clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
	});

	it("does not open a disabled outer tooltip when moving from a nested trigger to the parent area with zero delay", async () => {
		await render(TooltipNested, {
			outerArea: true,
			outerTriggerProps: { delay: 0, disabled: true },
		});

		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		dispatch(innerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(innerTrigger, "pointerenter", { clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("reopens the delayed outer tooltip when moving from a nested trigger to the parent area", async () => {
		const delay = 100;

		await render(TooltipNested, {
			providerDelay: delay,
			outerArea: true,
			innerTriggerProps: { delay: delay * 10 },
		});

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(delay);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await rest(delay);
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
	});

	it("does not re-announce an open outer tooltip when the pending reopen fires", async () => {
		const delay = 100;
		const onOpenChange = vi.fn();

		await render(TooltipNestedControlledReopen, { delay, onOpenChange });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		// Move back to the parent area so the local reopen is scheduled but not yet due.
		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		// The tooltip is opened from the outside before the pending reopen fires.
		dispatch(page.getByTestId("open-outer"), "click");
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);

		await rest(delay);
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("supports nested triggers inside a detached parent trigger", async () => {
		const delay = 100;

		await render(TooltipNestedDetached, { delay });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(delay);
		await settle();

		expect(page.getByTestId("inner-popup").element()).not.toBe(null);
		expect(page.getByTestId("outer-popup").query()).toBe(null);

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await rest(delay);
		await settle();

		expect(page.getByTestId("outer-popup").element()).toHaveTextContent("Row tooltip");
	});

	it("does not reopen the outer tooltip when rapidly moving back to a nested trigger", async () => {
		const delay = 100;

		await render(TooltipNested, { outerArea: true, outerTriggerProps: { delay } });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(delay);
		await settle();

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await rest(delay / 2);

		dispatch(outerArea, "mouseout", { relatedTarget: innerTrigger });
		dispatch(innerTrigger, "mouseover");

		await rest(delay / 2);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("does not reopen the outer tooltip when hovering the nested tooltip popup", async () => {
		const delay = 100;

		await render(TooltipNested, {
			outerArea: true,
			outerTriggerProps: { delay },
			innerTriggerProps: { delay: 0 },
		});

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(delay);
		await settle();

		const innerPopup = page.getByTestId("inner-popup").element();
		expect(page.getByTestId("outer-popup").query()).toBe(null);

		dispatch(innerPopup, "mouseover");

		await rest(delay);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("cancels the pending parent reopen when the pointer leaves the parent trigger", async () => {
		const delay = 100;

		await render(TooltipNested, { outerArea: true, outerTriggerProps: { delay } });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(delay);
		await settle();

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await rest(delay / 2);

		dispatch(outerTrigger, "mouseleave", { relatedTarget: document.body });

		await rest(delay);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("does not open the outer tooltip when the pointer moves onto a nested trigger before the delay expires", async () => {
		await render(TooltipNested, { outerArea: true });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(outerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(outerTrigger, "mousemove", { clientX: 10, clientY: 10 });

		await rest(OPEN_DELAY / 2);

		dispatch(innerTrigger, "pointerenter", { clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "pointermove", { clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("restarts the parent delay when moving from a nested trigger to the parent area", async () => {
		const delay = 100;

		await render(TooltipNested, {
			outerArea: true,
			outerTriggerProps: { delay },
			innerTriggerProps: { delay: delay * 10 },
		});

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(outerTrigger, "mousemove", { clientX: 10, clientY: 10 });

		await rest(delay / 2);

		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");

		await settle();
		expect(page.getByTestId("outer-popup").query()).toBe(null);

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await rest(delay / 2);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);

		await rest(delay / 2);
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
	});

	it("closes the outer tooltip when the pointer moves from outer area onto a nested trigger", async () => {
		await render(TooltipNested, { outerArea: true });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		// First open the outer tooltip by hovering the outer area
		dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(outerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(outerTrigger, "mousemove", { clientX: 10, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);

		// Now move onto the inner trigger — mouseover bubbles to the outer trigger,
		// which detects the nested trigger and closes itself.
		dispatch(innerTrigger, "pointerenter", { clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");

		await settle();

		// The outer tooltip should close
		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("opens the outer tooltip when hovering over the non-nested area", async () => {
		await render(TooltipNested, { outerArea: true });

		const outerTrigger = page.getByTestId("outer-trigger").element();

		dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(outerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(outerTrigger, "mousemove", { clientX: 10, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
		expect(page.getByTestId("inner-popup").query()).toBe(null);
	});

	it("does not open the outer tooltip when moving from the outer popup to a nested trigger", async () => {
		await render(TooltipNested, {
			outerArea: true,
			innerTriggerProps: { delay: OPEN_DELAY * 10 },
		});

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		// Open the outer tooltip via hover.
		dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(outerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(outerTrigger, "mousemove", { clientX: 10, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		const outerPopup = page.getByTestId("outer-popup").element();
		expect(outerPopup).not.toBe(null);

		// Hover the outer popup (it's portaled outside the trigger).
		dispatch(outerPopup, "pointerenter", { pointerType: "mouse", clientX: 200, clientY: 200 });
		dispatch(outerPopup, "mouseover");

		await settle();

		// Move back onto the nested trigger. The bubbling mouseover hits the
		// outer trigger and the close-on-nested-hover branch runs.
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("suppresses the safePolygon-driven open while a nested trigger is hovered", async () => {
		await render(TooltipNested, {
			outerArea: true,
			innerTriggerProps: { delay: OPEN_DELAY * 10 },
		});

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(outerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(outerTrigger, "mousemove", { clientX: 10, clientY: 10 });
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		// Repeated mouseMoves keep the safePolygon / mouseover path active, which
		// calls `setOpen(true)` via `useHoverReferenceInteraction`'s onMouseMove
		// handler — that path is now gated by `checkShouldOpen()`.
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mousemove", { clientX: 51, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("supports nested triggers with a Provider delay={0}", async () => {
		await render(TooltipNested, { providerDelay: 0, outerArea: true });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		dispatch(outerTrigger, "pointerenter", { pointerType: "mouse", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
		expect(page.getByTestId("inner-popup").element()).not.toBe(null);

		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
	});
});
