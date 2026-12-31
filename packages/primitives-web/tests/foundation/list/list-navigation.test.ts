// The list's focus through a Select (following the highlight, leaving value changes alone, a
// focused trigger clearing it), then through a Menu and a ContextMenu: hidden items, a nested
// list's close key, a context trigger that arrows don't open, a hover focus left before it lands.

import { userEvent as testingUserEvent } from "@testing-library/user-event";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { holdFrames, settle } from "../../kit/kit-frames.js";
import ListContextMenu from "./fixtures/list-context-menu.svelte";
import ListMenu from "./fixtures/list-menu.svelte";
import ListScrollingParentMenu from "./fixtures/list-scrolling-parent-menu.svelte";
import ListSelectReference from "./fixtures/list-select-reference.svelte";

describe("webListFocus", () => {
	it("focuses the highlighted item over the popup's first button, and keeps it on a value change", async () => {
		await render(ListSelectReference);

		await userEvent.tab();
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(page.getByRole("option", { name: "Apple" })).toHaveFocus();
		await userEvent.keyboard("{ArrowDown}");
		await expect.poll(() => document.activeElement).toHaveRole("option");
		await expect.element(page.getByRole("option", { name: "Blueberry" })).toHaveFocus();

		const reference = page.getByRole("button", { name: "Pick Blueberry" });
		// Simulated: WebKit's real click never focuses a button, and focus on it is the case.
		await testingUserEvent.click(reference.element());
		await expect
			.element(page.getByRole("option", { name: "Blueberry" }))
			.toHaveAttribute("aria-selected", "true");

		await expect.element(reference).toHaveFocus();
	});

	it("clears the highlight when the open list's trigger receives focus", async () => {
		await render(ListSelectReference);
		await userEvent.tab();
		await userEvent.keyboard("{ArrowDown}");
		const apple = page.getByRole("option", { name: "Apple" });
		await expect.element(apple).toHaveFocus();

		// A script's focus: a press on the open trigger closes the list, and Tab leaves it.
		(page.getByRole("combobox").element() as HTMLElement).focus();

		await expect.element(apple).not.toHaveAttribute("data-highlighted");
	});
});

describe("list navigation through a Menu", () => {
	it("skips visibility:hidden items in navigation", async () => {
		await render(ListMenu, {
			items: [{ label: "one", style: "visibility: hidden" }, { label: "two" }, { label: "three" }],
		});

		dispatch(page.getByRole("button", { name: "Toggle" }), "keydown", {
			key: "ArrowDown",
		});
		await expect.element(page.getByRole("menu")).toBeInTheDocument();
		await expect.element(page.getByTestId("item-1")).toHaveFocus();
	});

	it("scrolls the parent's item to the nearest edge when a nested list hands back its close key", async () => {
		await render(ListScrollingParentMenu, { count: 12 });
		const parent = page.getByTestId("parent-menu").element();
		const more = page.getByRole("menuitem", { name: "More" });
		await expect.element(more).toBeInTheDocument();
		(more.element() as HTMLElement).focus();
		await userEvent.keyboard("{ArrowRight}");
		await expect.element(page.getByRole("menuitem", { name: "Alpha" })).toHaveFocus();

		// The previous item is out of view below the scrolled-up list.
		parent.scrollTop = 0;
		const keys: KeyboardEvent[] = [];
		const record = (event: KeyboardEvent) => keys.push(event);
		document.addEventListener("keydown", record, { capture: true });
		onTestFinished(() => document.removeEventListener("keydown", record, { capture: true }));
		await userEvent.keyboard("{ArrowUp}");
		const previous = page.getByRole("menuitem", { name: "Item 11" });
		await expect.element(previous).toHaveFocus();
		await expect.element(page.getByTestId("submenu")).not.toBeInTheDocument();
		// Revealed to the nearest edge: the item's bottom meets the parent's bottom.
		const gap =
			previous.element().getBoundingClientRect().bottom - parent.getBoundingClientRect().bottom;
		expect(Math.abs(gap)).toBeLessThanOrEqual(1);
		// Stopped: its default, a smooth line scroll of the parent focus moved to, would carry the
		// item back out of view a few frames later.
		expect(keys.map((event) => event.defaultPrevented)).toEqual([true]);
	});

	describe("a context menu's trigger", () => {
		it("does not open on ArrowDown", async () => {
			await render(ListContextMenu);
			dispatch(page.getByTestId("trigger"), "keydown", { key: "ArrowDown" });
			await settle();
			await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
		});

		it("does not open on ArrowUp", async () => {
			await render(ListContextMenu);
			dispatch(page.getByTestId("trigger"), "keydown", { key: "ArrowUp" });
			await settle();
			await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
		});
	});

	it("cancels a pending item focus when the pointer leaves before focus lands", async () => {
		const frames = holdFrames();
		const highlighted = vi.fn();
		await render(ListMenu, {
			rootProps: { onItemHighlighted: (item) => highlighted(item) },
		});

		dispatch(page.getByRole("button", { name: "Toggle" }), "click");
		await settle();
		const item = page.getByTestId("item-0");
		await expect.element(item).toHaveAttribute("data-highlighted");
		await expect.element(item).not.toHaveFocus();

		dispatch(item, "pointerleave", {
			pointerType: "mouse",
			relatedTarget: document.body,
		});
		frames.runAll();

		await expect.element(item).not.toHaveFocus();
		await expect.element(item).not.toHaveAttribute("data-highlighted");
		expect(highlighted).toHaveBeenLastCalledWith(undefined);
	});
});
