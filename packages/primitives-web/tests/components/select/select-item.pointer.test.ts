// Select.Item released over after a press on the trigger opened the select: chosen or not by the
// time since opening (on fake timers, so the DOM is read with a plain `expect` after `settle()`)
// and the distance dragged, and the focus that gives.

import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { ComponentProps } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const named = (...values: string[]) => values.map((value) => ({ value, label: value }));
const ONE_TWO = named("one", "two");
const ONE_TWO_THREE = named("one", "two", "three");
const PLACEHOLDER = "Select font";

const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const shown = () => page.getByTestId("value").element().textContent;

/** The demo, its Select.Value with a test id and the given placeholder, or none. */
function setup({ placeholder, ...props }: ComponentProps<typeof SelectDemo> = {}) {
	return render(SelectDemo, {
		...props,
		valueProps: { "data-testid": "value", placeholder },
	});
}

/** Lets `ms` of fake time pass, then applies Svelte's updates. */
async function rest(ms: number) {
	vi.advanceTimersByTime(ms);
	await settle();
}

// The press, the drag and the release are dispatched: the drag's distance is what these cases set,
// and Playwright's moves report the distance they cover (WebKit's, none).

/** A press on the trigger that opens the popup a frame later and is held there. */
async function pressTrigger() {
	dispatch(trigger(), "mousedown");
	await nextFrame();
	await settle();
	expect(listbox().query()).not.toBe(null);
}

/** The held mouse moving over `item`, `movementY` pixels down per move, `times` moves. */
function drag(item: Element, movementY: number, times = 1) {
	dispatch(item, "pointerenter", { pointerType: "mouse" });
	for (let i = 0; i < times; i += 1) {
		dispatch(item, "pointermove", { pointerType: "mouse", buttons: 1, movementY });
	}
}

/** The held mouse released over `item`. */
async function release(item: Element) {
	dispatch(item, "mouseup");
	await settle();
}

describe("Select.Item", () => {
	beforeEach(() => {
		vi.useFakeTimers({
			toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
		});
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	describe("released over after a press on the trigger", () => {
		it("leaves an item unchosen when released at once over it, showing the placeholder", async () => {
			const fonts = [
				{ label: "Sans-serif", value: "sans" },
				{ label: "Serif", value: "serif" },
				{ label: "Monospace", value: "mono" },
				{ label: "Cursive", value: "cursive" },
			];
			await setup({
				rootProps: { items: fonts },
				placeholder: PLACEHOLDER,
				items: fonts.map((font) => ({ value: font.value, label: font.label })),
			});
			expect(shown()).toBe("Select font");
			await pressTrigger();
			const item = option("Sans-serif").element();
			dispatch(item, "mousemove");

			await rest(250);
			await release(item);

			expect(shown()).toBe("Select font");
		});

		it("leaves an item unchosen when released within the delay over an aligned popup", async () => {
			await setup({
				rootProps: { defaultValue: "one" },
				positionerProps: { alignItemWithTrigger: true },
				items: ONE_TWO,
			});
			expect(shown()).toBe("one");
			await pressTrigger();

			await rest(250);
			await release(option("two").element());

			expect(shown()).toBe("one");
		});

		it("chooses an item dragged over before the delay, calling its onclick once", async () => {
			const handleClick = vi.fn();
			await setup({
				placeholder: PLACEHOLDER,
				items: [
					{ value: "one", label: "one", props: { onclick: handleClick } },
					{ value: "two", label: "two" },
				],
			});
			await pressTrigger();
			const item = option("one").element();
			drag(item, 2, 4);

			// A drag over the items lets a release choose before the delay.
			await rest(100);
			await release(item);

			expect(shown()).toBe("one");
			expect(handleClick).toHaveBeenCalledOnce();
		});

		it("calls no onclick of a disabled item dragged over", async () => {
			const handleClick = vi.fn();
			await setup({
				placeholder: PLACEHOLDER,
				items: [
					{ value: "one", label: "one", props: { disabled: true, onclick: handleClick } },
					{ value: "two", label: "two" },
				],
			});
			await pressTrigger();
			const item = option("one").element();
			drag(item, 2, 4);

			await rest(100);
			await release(item);

			// A release over a disabled item makes no click on it at all.
			expect(handleClick).not.toHaveBeenCalled();
		});

		it("leaves a disabled item dragged over unchosen", async () => {
			const handleValueChange = vi.fn();
			await setup({
				rootProps: { onValueChange: handleValueChange },
				placeholder: PLACEHOLDER,
				items: [
					{ value: "one", label: "one", props: { disabled: true } },
					{ value: "two", label: "two" },
				],
			});
			await pressTrigger();
			const item = option("one").element();
			drag(item, 2, 4);

			await rest(100);
			await release(item);

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(shown()).toBe("Select font");
		});

		it("leaves an item unchosen by the mouse release that follows a touch", async () => {
			const handleValueChange = vi.fn();
			await setup({
				rootProps: { onValueChange: handleValueChange },
				placeholder: PLACEHOLDER,
				items: ONE_TWO,
			});
			await pressTrigger();
			const item = option("one").element();
			// A finger over the item; the browser's compatibility mouseup follows it.
			dispatch(item, "pointerenter", { pointerType: "touch" });

			await rest(500);
			await release(item);

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(shown()).toBe("Select font");
		});

		it("adds up the distance dragged across items", async () => {
			await setup({
				rootProps: { defaultValue: "one" },
				positionerProps: { alignItemWithTrigger: true },
				items: ONE_TWO_THREE,
			});
			await pressTrigger();
			drag(option("two").element(), 4);
			const three = option("three").element();
			drag(three, 4);

			await rest(100);
			await release(three);

			expect(shown()).toBe("three");
		});

		it("chooses an item dragged over while highlightItemOnHover is off, without highlighting it", async () => {
			await setup({
				rootProps: { highlightItemOnHover: false },
				placeholder: PLACEHOLDER,
				items: ONE_TWO,
			});
			await pressTrigger();
			const item = option("two").element();
			drag(item, 8);
			await settle();
			expect(item).not.toHaveAttribute("data-highlighted");

			await rest(500);
			await release(item);

			expect(shown()).toBe("two");
		});

		it("leaves an item unchosen after a drag too short to count, within the delay", async () => {
			await setup({
				rootProps: { defaultValue: "one" },
				positionerProps: { alignItemWithTrigger: true },
				items: ONE_TWO,
			});
			expect(shown()).toBe("one");
			await pressTrigger();
			const item = option("two").element();
			drag(item, 2);

			await rest(100);
			await release(item);

			expect(shown()).toBe("one");
		});

		it("chooses an item after a short drag once the delay has passed", async () => {
			await setup({
				rootProps: { defaultValue: "one" },
				positionerProps: { alignItemWithTrigger: true },
				items: ONE_TWO,
			});
			await pressTrigger();
			const item = option("two").element();
			drag(item, 2);

			await rest(500);
			await release(item);

			expect(shown()).toBe("two");
		});

		it("ignores a click whose press didn't start on the item", async () => {
			await setup({
				rootProps: { highlightItemOnHover: false },
				placeholder: PLACEHOLDER,
				positionerProps: { alignItemWithTrigger: true },
				items: ONE_TWO,
			});
			dispatch(trigger(), "pointerdown", { pointerType: "mouse" });
			dispatch(trigger(), "mousedown");
			await nextFrame();
			await settle();
			expect(listbox().query()).not.toBe(null);
			const item = option("one").element();

			// The click a browser sends on the element a press began elsewhere and ended on.
			dispatch(item, "mouseup");
			dispatch(item, "click", { detail: 1 });
			await settle();

			expect(shown()).toBe("Select font");
		});

		it("leaves an item unchosen when its onclick calls preventSohedraHandler", async () => {
			const handleClick = vi.fn((event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler());
			await setup({
				placeholder: PLACEHOLDER,
				items: [
					{ value: "one", label: "one", props: { onclick: handleClick } },
					{ value: "two", label: "two" },
				],
			});
			await pressTrigger();
			const item = option("one").element();
			drag(item, 8);

			await rest(500);
			await release(item);

			expect(handleClick).toHaveBeenCalledOnce();
			expect(shown()).toBe("Select font");
			expect(listbox().query()).not.toBe(null);
		});

		it("focuses the item it chooses, so the arrow keys go on from there", async () => {
			await setup({
				rootProps: { multiple: true, highlightItemOnHover: false },
				items: ONE_TWO_THREE,
			});
			dispatch(trigger(), "mousedown");
			await nextFrame();
			await settle();
			expect(listbox().query()).not.toBe(null);
			const item = option("two").element();
			drag(item, 8);
			expect(item).not.toHaveFocus();

			await rest(500);
			await release(item);
			expect(item).toHaveAttribute("aria-selected", "true");
			expect(item).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");
			await nextFrame();
			await settle();
			expect(option("three").element()).toHaveFocus();
		});
	});

	it("calls its onclick once for a click after the delay", async () => {
		const onClick = vi.fn();
		await setup({
			positionerProps: { alignItemWithTrigger: false },
			items: [
				{ value: "a", label: "a" },
				{ value: "b", label: "b", props: { onclick: onClick } },
			],
		});
		await userEvent.click(trigger());
		await nextFrame();
		await settle();

		await rest(500);
		await userEvent.click(option("b"));
		await settle();

		expect(trigger().element()).toHaveAttribute("aria-expanded", "false");
		expect(onClick).toHaveBeenCalledTimes(1);
	});
});
