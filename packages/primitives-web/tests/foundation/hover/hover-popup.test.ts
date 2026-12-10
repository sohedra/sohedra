// The popup side of hover opening (`useHoverPopup`), through a PreviewCard: entering the popup keeps
// it open, leaving it starts the close delay, and only its own nested trigger's press pins it. Fake
// time: the pointer's events are sent at the fake times the case counts.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import PreviewCardDemo from "../../components/preview-card/fixtures/preview-card-demo.svelte";
import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import HoverPopupInInteractive from "./fixtures/hover-popup-in-interactive.svelte";

describe("useHoverPopup", () => {
	useFakeTime();

	// Every hoverable popup has a safe polygon, which keeps it open for a leave towards it, so the
	// pointer leaves the trigger through its top edge, away from the popup below.
	it("keeps the popup open when the floating element is entered before closeDelay elapses", async () => {
		await render(PreviewCardDemo, { triggerProps: { delay: 0, closeDelay: 500 } });
		const trigger = page.getByTestId("trigger").element();
		dispatch(trigger, "mouseenter");
		await settle();
		const positioner = page.getByTestId("positioner").element();
		const rect = trigger.getBoundingClientRect();

		dispatch(trigger, "mouseleave", {
			clientX: rect.left + rect.width / 2,
			clientY: rect.top,
			relatedTarget: document.body,
		});
		await rest(499);
		dispatch(positioner, "mouseenter");
		await rest(500);
		expect(page.getByTestId("popup").element()).toBeInTheDocument();

		dispatch(positioner, "mouseleave");
		await rest(499);
		expect(page.getByTestId("popup").element()).toBeInTheDocument();
		await rest(1);
		expect(page.getByTestId("popup").query()).not.toBeInTheDocument();
	});

	// The popup sits in a focusable element that opens a popup itself: neither is the popup's own.
	it.each([
		{ name: "text in the popup", target: "content" },
		{ name: "an ordinary button in the popup", target: "action" },
		{ name: "text in the popup that says it opens one", target: "labelled" },
	])(
		"closes on leave after a press on $name inside an element that opens a popup",
		async ({ target }) => {
			await render(HoverPopupInInteractive);
			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "mouseenter");
			await settle();
			const positioner = page.getByTestId("positioner").element();

			dispatch(trigger, "mouseleave", { relatedTarget: positioner });
			dispatch(positioner, "mouseenter");
			dispatch(page.getByTestId(target).element(), "pointerdown");
			dispatch(positioner, "mouseleave");
			await rest(100);

			expect(page.getByTestId("popup").query()).not.toBeInTheDocument();
		},
	);
});
