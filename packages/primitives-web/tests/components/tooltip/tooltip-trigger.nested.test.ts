// Tooltip.Trigger inside another tooltip's trigger: what counts as a nested trigger (a shadow root,
// an empty composed path, disabled, touch) and one under a focus- or controlled-open outer tooltip.
// Fake time: the pointer's events are sent at the points and times each case counts.
import { TOOLTIP_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/tooltip";
import { flushSync, mount, unmount } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { TooltipRootChangeEventDetails } from "#lib/components/tooltip/tooltip-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipNested from "./fixtures/tooltip-nested.svelte";

/** A controlled `open` that never changes: records each change request and refuses it. */
function fixedOpen(spy: (open: boolean, eventDetails: TooltipRootChangeEventDetails) => void) {
	return (open: boolean, eventDetails: TooltipRootChangeEventDetails) => {
		spy(open, eventDetails);
		eventDetails.cancel();
	};
}

describe("Tooltip.Trigger nested in a trigger", () => {
	useFakeTime();

	// A focus opens a tooltip only while it is `:focus-visible`: after a key, not a click.
	beforeEach(async () => {
		await userEvent.keyboard("{Escape}");
	});

	it("keeps a focus-opened outer tooltip open when hovering over a nested trigger", async () => {
		await render(TooltipNested, {
			outerElement: "focusable-span",
			innerTriggerProps: { delay: OPEN_DELAY * 10 },
		});

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		(outerTrigger as HTMLElement).focus();
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);

		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
	});

	it("keeps a controlled-open outer tooltip open when hovering over a nested trigger", async () => {
		const onOpenChange = vi.fn();

		await render(TooltipNested, {
			rootProps: { open: true, onOpenChange: fixedOpen(onOpenChange) },
			innerTriggerProps: { delay: OPEN_DELAY * 10 },
		});

		const innerTrigger = page.getByTestId("inner-trigger").element();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);

		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("does not open the outer tooltip when focusing a nested tooltip trigger", async () => {
		await render(TooltipNested, { providerDelay: 0, outerElement: "div" });

		const innerTrigger = page.getByTestId("inner-trigger").element();

		(innerTrigger as HTMLElement).focus();
		await settle();

		expect(page.getByTestId("inner-popup").element()).not.toBe(null);
		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("closes a focus-opened inner tooltip when the inner trigger loses focus", async () => {
		await render(TooltipNested, {
			providerDelay: 0,
			rootProps: { open: false, onOpenChange: fixedOpen(() => {}) },
			outerElement: "div",
			after: true,
		});

		const innerTrigger = page.getByTestId("inner-trigger").element();
		const after = page.getByTestId("after").element();

		(innerTrigger as HTMLElement).focus();
		await settle();

		expect(page.getByTestId("inner-popup").element()).not.toBe(null);

		(after as HTMLElement).focus();
		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("inner-popup").query()).toBe(null);
	});

	it("allows the parent tooltip to open when a nested trigger is disabled", async () => {
		await render(TooltipNested, { innerTriggerProps: { disabled: true } });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(outerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseenter");
		dispatch(innerTrigger, "pointerenter", { pointerType: "mouse", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseenter");
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

		await rest(OPEN_DELAY);
		await settle();

		// The outer tooltip should open since the nested trigger is disabled
		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
		expect(page.getByTestId("inner-popup").query()).toBe(null);
	});

	it("does not open the outer tooltip when hovering over a nested trigger inside a shadow root", async () => {
		const host = document.body.appendChild(document.createElement("div"));
		const shadowRoot = host.attachShadow({ mode: "open" });
		const container = document.createElement("div");
		shadowRoot.appendChild(container);
		let component: ReturnType<typeof mount> | undefined;

		try {
			component = mount(TooltipNested, { target: container, props: { innerElement: "div" } });
			flushSync();
			await settle();

			const outerTrigger = shadowRoot.querySelector('[data-testid="outer-trigger"]') as HTMLElement;
			const innerTrigger = shadowRoot.querySelector('[data-testid="inner-trigger"]') as HTMLElement;
			const innerShadowRoot = innerTrigger.attachShadow({ mode: "open" });
			const innerShadowTarget = document.createElement("span");
			innerShadowTarget.textContent = "Inner shadow target";
			innerShadowRoot.appendChild(innerShadowTarget);

			// Hover the outer trigger first so the outer tooltip starts its open delay.
			dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
			dispatch(outerTrigger, "pointerenter", { clientX: 10, clientY: 10 });
			dispatch(outerTrigger, "mouseenter");
			dispatch(outerTrigger, "mousemove", { clientX: 10, clientY: 10 });

			// Onto a target in the inner trigger's shadow root before the delay ends: the composed
			// mouseover reaches the outer trigger, which finds the inner trigger's marker out of the
			// shadow tree and stays closed.
			dispatch(innerTrigger, "pointerenter", { clientX: 50, clientY: 10 });
			dispatch(innerTrigger, "mouseenter");
			innerShadowTarget.dispatchEvent(
				new MouseEvent("mouseover", {
					bubbles: true,
					composed: true,
					clientX: 50,
					clientY: 10,
				}),
			);
			dispatch(innerTrigger, "mousemove", { clientX: 50, clientY: 10 });

			await rest(OPEN_DELAY);
			await settle();

			expect(page.getByTestId("outer-popup").query()).toBe(null);
		} finally {
			if (component) {
				void unmount(component);
			}
			host.remove();
		}
	});

	it("falls back to the event target when the composed path is empty", async () => {
		await render(TooltipNested, { innerPortal: false });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();

		// Start the outer open delay so only nested trigger detection keeps it closed.
		dispatch(outerTrigger, "pointerdown", { pointerType: "mouse" });
		dispatch(outerTrigger, "mouseenter");
		dispatch(outerTrigger, "mousemove");

		// `composedPath()` is empty once an event has finished dispatching. Svelte's delegated
		// dispatch walks the composed path itself, so only the trigger's handler sees it empty.
		const mouseOverEvent = new MouseEvent("mouseover", { bubbles: true, composed: true });
		const composedPath = mouseOverEvent.composedPath.bind(mouseOverEvent);
		Object.defineProperty(mouseOverEvent, "composedPath", {
			value: () => (mouseOverEvent.currentTarget === outerTrigger ? [] : composedPath()),
		});
		innerTrigger.dispatchEvent(mouseOverEvent);

		await rest(OPEN_DELAY);
		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("does not reopen the outer tooltip via the local reopen path for touch pointers", async () => {
		await render(TooltipNested, { outerArea: true, outerTriggerProps: { delay: 0 } });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		// A touch interaction sets pointerTypeRef to 'touch'.
		dispatch(outerTrigger, "pointerenter", { pointerType: "touch", clientX: 10, clientY: 10 });
		dispatch(innerTrigger, "pointerenter", { pointerType: "touch", clientX: 50, clientY: 10 });
		dispatch(innerTrigger, "mouseover");

		await settle();

		// Move from the inner trigger back to the outer area; the local reopen
		// path is gated on `isMouseLikePointerType`, so a touch pointer must not
		// queue or fire a reopen.
		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").query()).toBe(null);
	});

	it("allows mouse hover after leaving a touch interaction", async () => {
		await render(TooltipNested, { outerArea: true, outerTriggerProps: { delay: 0 } });

		const outerTrigger = page.getByTestId("outer-trigger").element();
		const innerTrigger = page.getByTestId("inner-trigger").element();
		const outerArea = page.getByTestId("outer-area").element();

		// Start with a touch interaction, then leave the trigger before the next hover.
		dispatch(outerTrigger, "pointerenter", { pointerType: "touch", clientX: 10, clientY: 10 });
		dispatch(outerTrigger, "mouseleave", { relatedTarget: document.body });

		// A later mouse-only hover should not be suppressed by the previous touch input.
		dispatch(innerTrigger, "mouseover");
		dispatch(innerTrigger, "mouseout", { relatedTarget: outerArea });
		dispatch(outerArea, "mouseover");

		await settle();

		expect(page.getByTestId("outer-popup").element()).not.toBe(null);
	});
});
