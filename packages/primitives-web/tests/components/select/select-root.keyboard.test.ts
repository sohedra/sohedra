// Select.Root's arrow, Home and End keys through its items: opening on the selected item and
// choosing another, across groups, past items removed while it opens, and an ArrowUp opening that a
// later pointer opening doesn't repeat.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextFrame } from "../../kit/kit-frames.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const trigger = () => page.getByRole("combobox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const named = (...values: string[]) => values.map((value) => ({ value, label: value }));

/** Moves focus to the trigger from a script: a click would open it with the pointer. */
async function focusTrigger() {
	(trigger().element() as HTMLElement).focus();
	await expect.element(trigger()).toHaveFocus();
}

describe("Select.Root", () => {
	it("opens on the selected item with ArrowDown, then moves to and chooses another", async () => {
		await render(SelectDemo, {
			rootProps: { defaultValue: "b" },
			valueProps: { "data-testid": "value" },
			items: named("a", "b"),
		});
		await focusTrigger();

		await userEvent.keyboard("{ArrowDown}");
		await expect.element(option("b")).toHaveFocus();
		expect(document.activeElement).toBe(option("b").element());
		await userEvent.keyboard("{ArrowUp}");
		await expect.element(option("a")).toHaveFocus();
		expect(document.activeElement).toBe(option("a").element());
		await userEvent.keyboard("{Enter}");

		await expect.poll(() => page.getByTestId("value").element().textContent).toBe("a");
	});

	it("moves across groups without stopping on their labels or separators", async () => {
		await render(SelectDemo, {
			positionerProps: { alignItemWithTrigger: false },
			separator: true,
			groups: [
				{ label: "Fruits", items: named("apple", "banana") },
				{ label: "Vegetables", items: named("carrot", "leek") },
			],
		});
		await focusTrigger();

		await userEvent.keyboard("{ArrowDown}");
		await expect.element(option("apple")).toHaveFocus();
		await userEvent.keyboard("{ArrowDown}{ArrowDown}");
		await expect.element(option("carrot")).toHaveFocus();
		await userEvent.keyboard("{End}");
		await expect.element(option("leek")).toHaveFocus();
		await userEvent.keyboard("{Home}");

		await expect.element(option("apple")).toHaveFocus();
	});

	it("moves past items removed just after it opened", async () => {
		const all = named("Add to Library", "Add to Playlist", "Play Next", "Play Last", "Favorite");
		const screen = await render(SelectDemo, { items: [...all, ...named("Share")] });
		await focusTrigger();
		await userEvent.keyboard("{ArrowDown}");
		await expect.poll(() => page.getByRole("listbox").query()).not.toBe(null);

		// The app filters the items once the popup is open.
		await screen.rerender({ items: named("Add to Library", "Favorite", "Share") });
		await expect.poll(() => option("Play Next").query()).toBe(null);
		await userEvent.keyboard("{ArrowDown}");
		await userEvent.keyboard("{ArrowDown}"); // Share
		await userEvent.keyboard("{ArrowDown}"); // Share still

		await expect.element(option("Share")).toHaveFocus();
	});

	it("doesn't repeat an ArrowUp opening on a later opening by the pointer", async () => {
		// A selected item claims the keyboard opening, so the ArrowUp is never consumed.
		const screen = await render(SelectDemo, {
			value: "b",
			positionerProps: { alignItemWithTrigger: false },
			items: named("a", "b", "c"),
		});
		await focusTrigger();
		await userEvent.keyboard("{ArrowUp}");
		await expect.element(option("b")).toHaveFocus();
		await userEvent.keyboard("{Escape}");
		await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

		await screen.rerender({ value: null });
		await userEvent.click(trigger());
		await expect.element(page.getByRole("listbox")).toHaveFocus();
		// An ArrowUp opening highlights the last item a frame or two after the popup opens.
		await nextFrame();
		await nextFrame();
		await nextFrame();

		await expect.element(option("c")).not.toHaveAttribute("data-highlighted");
	});
});
