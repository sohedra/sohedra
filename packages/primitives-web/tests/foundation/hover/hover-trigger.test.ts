// The trigger side of hover opening (`useHoverTrigger`): a delayed open cancelled by a leave with
// no close delay (a PreviewCard), and a rest delay that restarts with each move (a Popover with
// `openOnHover`). Fake time: the pointer's events are sent at the fake times the cases count.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import PreviewCardDemo from "../../components/preview-card/fixtures/preview-card-demo.svelte";
import { dispatch } from "../../kit/kit-events.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import FocusPopover from "../focus/fixtures/focus-popover.svelte";

describe("useHoverTrigger", () => {
	useFakeTime();

	describe("prop: delay", () => {
		it("does not open when the pointer leaves before the delay with a close delay of 0", async () => {
			await render(PreviewCardDemo, { triggerProps: { delay: 500, closeDelay: 0 } });
			const trigger = page.getByTestId("trigger").element();

			dispatch(trigger, "mouseenter");
			await rest(499);
			dispatch(trigger, "mouseleave");
			await rest(1);

			expect(page.getByTestId("popup").query()).not.toBeInTheDocument();
		});
	});

	// A Popover trigger doesn't count its first move as entering: the pointer enters before it moves.
	it("opens once the pointer rests for the delay, which each move restarts", async () => {
		await render(FocusPopover, { triggerProps: { openOnHover: true, delay: 100 } });
		const trigger = page.getByTestId("anchor").element();

		dispatch(trigger, "mouseenter");
		dispatch(trigger, "mousemove", { movementX: 10, movementY: 10 });
		await rest(99);
		dispatch(trigger, "mousemove", { movementX: 10, movementY: 10 });
		await rest(1);
		expect(page.getByTestId("popup").query()).not.toBeInTheDocument();

		dispatch(trigger, "mousemove", { movementX: 10, movementY: 10 });
		await rest(100);
		expect(page.getByTestId("popup").element()).toBeInTheDocument();
	});
});
