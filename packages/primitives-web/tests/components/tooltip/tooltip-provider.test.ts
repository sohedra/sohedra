// Tooltip.Provider: the delay, close delay and timeout its tooltips share, and its group when a
// member unmounts or opens. Fake clocks, the DOM read after `settle()`; a case counting a delay to
// the millisecond sends the pointer's events itself (`fakeHover`): a real move takes fake time.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { TOOLTIP_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/tooltip";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipProviderGroup from "./fixtures/tooltip-provider-group.svelte";

const text = (value: string) => page.getByText(value, { exact: true }).query();
const trigger = (name = "") => page.getByTestId(`trigger-${name}`).element();
const popup = (name: string) => page.getByTestId(`popup-${name}`);

describe("Tooltip.Provider", () => {
	useFakeTime();

	describe("prop: delay", () => {
		it("waits for the delay before showing the tooltip", async () => {
			await render(TooltipProviderGroup, { providerProps: { delay: 10_000 } });

			await userEvent.hover(trigger());
			await settle();
			expect(text("Content")).toBe(null);

			await rest(1_000);
			expect(text("Content")).toBe(null);

			await rest(9_000);
			expect(text("Content")).not.toBe(null);
		});

		it("opens at once with delay=0", async () => {
			await render(TooltipProviderGroup, { providerProps: { delay: 0 } });

			await userEvent.hover(trigger());
			await rest(0);

			expect(text("Content")).not.toBe(null);
		});

		it("takes the trigger's delay over the provider's", async () => {
			await render(TooltipProviderGroup, { providerProps: { delay: 10 }, triggerDelay: 100 });

			fakeHover(trigger());
			await settle();
			expect(text("Content")).toBe(null);

			await rest(99);
			expect(text("Content")).toBe(null);

			await rest(1);
			expect(text("Content")).not.toBe(null);
		});
	});

	describe("prop: closeDelay", () => {
		it("waits for the closeDelay before hiding the tooltip", async () => {
			await render(TooltipProviderGroup, { providerProps: { closeDelay: 400 } });

			await userEvent.hover(trigger());
			await rest(OPEN_DELAY);
			expect(text("Content")).not.toBe(null);

			fakeLeave(trigger());
			await rest(300);
			expect(text("Content")).not.toBe(null);

			await rest(300);
			expect(text("Content")).toBe(null);
		});

		it("uses the latest closeDelay after the prop updates", async () => {
			const screen = await render(TooltipProviderGroup, { providerProps: { closeDelay: 400 } });

			await userEvent.hover(trigger());
			await rest(OPEN_DELAY);
			expect(text("Content")).not.toBe(null);

			await screen.rerender({ providerProps: { closeDelay: 1000 } });
			fakeLeave(trigger());
			await rest(999);
			expect(text("Content")).not.toBe(null);

			await rest(1);
			expect(text("Content")).toBe(null);
		});
	});

	describe("prop: timeout", () => {
		function renderTwoTooltips({
			timeout,
			providerDelay = 100,
			triggerDelay,
		}: {
			timeout: number;
			providerDelay?: number;
			triggerDelay?: number;
		}) {
			return render(TooltipProviderGroup, {
				providerProps: { delay: providerDelay, timeout },
				names: ["One", "Two"],
				triggerDelay,
			});
		}

		it("opens an adjacent tooltip instantly while the group is active", async () => {
			await renderTwoTooltips({ timeout: 400 });

			fakeHover(trigger("One"));
			await rest(100);
			expect(text("Content One")).not.toBe(null);

			fakeLeave(trigger("One"));
			fakeHover(trigger("Two"));
			await rest(0);
			expect(text("Content Two")).not.toBe(null);
			expect(text("Content One")).toBe(null);
		});

		it("takes a trigger's delay over delay=0 outside the instant phase", async () => {
			await renderTwoTooltips({ timeout: 400, providerDelay: 0, triggerDelay: 100 });

			fakeHover(trigger("One"));
			await rest(99);
			expect(text("Content One")).toBe(null);
			await rest(1);
			expect(text("Content One")).not.toBe(null);

			fakeLeave(trigger("One"));
			fakeHover(trigger("Two"));
			await rest(0);
			expect(text("Content Two")).not.toBe(null);
			expect(text("Content One")).toBe(null);

			fakeLeave(trigger("Two"));
			await rest(400);

			fakeHover(trigger("One"));
			await rest(99);
			expect(text("Content One")).toBe(null);
			await rest(1);
			expect(text("Content One")).not.toBe(null);
		});

		it("requires the full delay again once the timeout elapses", async () => {
			await renderTwoTooltips({ timeout: 400 });

			fakeHover(trigger("One"));
			await rest(100);
			expect(text("Content One")).not.toBe(null);

			fakeLeave(trigger("One"));
			await rest(400);

			fakeHover(trigger("Two"));
			await settle();
			expect(text("Content Two")).toBe(null);
			await rest(100);
			expect(text("Content Two")).not.toBe(null);
		});

		it.each([0, 100])("takes a timeout that changes to %s after the close", async (timeout) => {
			const screen = await renderTwoTooltips({ timeout: 400 });

			fakeHover(trigger("One"));
			await rest(100);
			expect(text("Content One")).not.toBe(null);
			fakeLeave(trigger("One"));
			await rest(0);
			expect(text("Content One")).toBe(null);

			await screen.rerender({ providerProps: { delay: 100, timeout } });
			await rest(timeout);

			fakeHover(trigger("Two"));
			await rest(0);
			expect(text("Content Two")).toBe(null);
			await rest(100);
			expect(text("Content Two")).not.toBe(null);
		});
	});

	describe("when a member unmounts", () => {
		const group = { providerProps: { delay: 1000, closeDelay: 100, timeout: 500 } };

		it("keeps the active context when an inactive consumer unmounts", async () => {
			await render(TooltipProviderGroup, {
				...group,
				names: ["one", "two", "three"],
				removable: "two",
			});

			await userEvent.hover(trigger("one"));
			await rest(1000);
			expect(popup("one").element()).toBeInTheDocument();

			// Dispatched: a real click takes fake time as long as it runs, past the group's timeout
			// when loaded.
			dispatch(page.getByRole("button", { name: "Remove two" }), "click");
			await settle();
			expect(page.getByTestId("trigger-two").query()).not.toBeInTheDocument();

			// Fake time: the group opens the next tooltip within a millisecond.
			fakeLeave(trigger("one"));
			fakeHover(trigger("three"));
			await rest(1);
			expect(popup("one").query()).not.toBeInTheDocument();
			expect(popup("three").element()).toBeInTheDocument();
		});

		it("keeps the timeout active when the last closed consumer unmounts", async () => {
			await render(TooltipProviderGroup, { ...group, names: ["one", "two"], removable: "one" });

			await userEvent.hover(trigger("one"));
			await rest(1000);

			fakeLeave(trigger("one"));
			await rest(100);
			expect(popup("one").query()).not.toBeInTheDocument();

			// Dispatched: a real click takes fake time as long as it runs, past the group's timeout
			// when loaded.
			dispatch(page.getByRole("button", { name: "Remove one" }), "click");
			await settle();
			expect(page.getByTestId("trigger-one").query()).not.toBeInTheDocument();

			fakeHover(trigger("two"));
			await rest(1);
			expect(popup("two").element()).toBeInTheDocument();
		});
	});
	describe("when another member opens", () => {
		it("closes a tooltip its close delay still keeps open", async () => {
			const onOpenChange = vi.fn();
			await render(TooltipProviderGroup, {
				names: ["First", "Second"],
				triggerDelay: 0,
				closeDelays: { First: 10000 },
				onOpenChange,
			});

			await userEvent.hover(trigger("First"));
			await settle();
			expect(text("Content First")).not.toBe(null);
			// The close delay keeps the first tooltip open after the pointer leaves.
			fakeLeave(trigger("First"));
			await settle();
			expect(text("Content First")).not.toBe(null);

			await userEvent.hover(trigger("Second"));
			await rest(0);

			expect(text("Content Second")).not.toBe(null);
			expect(text("Content First")).toBe(null);
			const firstCalls = onOpenChange.mock.calls.filter(([name]) => name === "First");
			expect(firstCalls.at(-1)?.[1]).toBe(false);
			expect(firstCalls.at(-1)?.[2].reason).toBe(REASONS.none);
		});
	});
});
