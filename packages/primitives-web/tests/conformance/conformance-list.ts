// The suite every list popup runs (Select, Menu, Combobox): opening, keys and the list's ends,
// typeahead, the pointer's highlight, dismissal without a commit, scrolling into view, axe. Its
// typeahead pause runs on fake timers, so it reads the DOM with plain `expect` after `settle()`.
import type { Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { type AxeOptions, expectNoAxeViolations } from "../kit/kit-axe.js";
import { dispatch, moveOnto } from "../kit/kit-events.js";
import { nextFrame, settle } from "../kit/kit-frames.js";
import { tabOnto } from "../kit/kit-keyboard.js";
import ConformanceListDialog from "./fixtures/conformance-list-dialog.svelte";
import ConformanceListForm from "./fixtures/conformance-list-form.svelte";

/** The props of a list popup's parts the suite sets, which a member maps onto its fixture. */
export type ListConformanceParts = {
	/** Props for the root part: `defaultValue` and `onValueChange` for a selectable list. */
	root?: Record<string, unknown>;
	/** The items' labels, in order; each is also the item's value. */
	items: readonly string[];
	/** The labels of the items rendered disabled. */
	disabledItems: readonly string[];
	/** A click handler on every item. */
	onItemClick?: (event: MouseEvent) => void;
	/** The style of the element that scrolls the items. */
	listStyle: string;
	/** The style of each item. */
	itemStyle: string;
};

/** Describes a list popup to the suite: its fixture, how the parts' props map onto it, and its kind. */
export type ListConformanceSetup = {
	/**
	 * The list popup from all its parts. The element that opens it (and keeps focus while it is
	 * closed) has `data-testid="trigger"`, the popup `data-testid="popup"`, the element that scrolls
	 * the items `data-testid="list"`, and a button named `outside` follows the list.
	 */
	// oxlint-disable-next-line typescript/no-explicit-any -- each list's fixture has its own props
	demo: Component<any>;
	/** Maps the parts' props onto the fixture's props. */
	props: (parts: ListConformanceParts) => Record<string, unknown>;
	/** The items' role. */
	itemRole: "option" | "menuitem";
	/** The accessible name of the button after the list: Tab reaches it from the trigger. */
	outside: string;
	/**
	 * Whether the list has a value: activating an item then calls the root's `onValueChange` with
	 * its label, and opening highlights, reveals and marks the selected item.
	 */
	selectable: boolean;
	/** Where focus rests while the open list highlights no item. */
	restingFocus: "popup" | "trigger";
	/** Whether the open popup keeps the pointer from the rest of the page. */
	modal: boolean;
	/**
	 * What the arrow keys do past the first or last item: `stop` there, `wrap` to the other end, or
	 * `escape` the list, highlighting nothing.
	 */
	listEnd: "stop" | "wrap" | "escape";
	/**
	 * Where focus goes with the highlight: onto the item (`dom`), or it stays on the trigger, which
	 * points at the item through `aria-activedescendant` (`virtual`). @default "dom"
	 */
	focusModel?: "dom" | "virtual";
	/** Whether Home and End move the highlight (a text input keeps them for its caret). @default true */
	homeEnd?: boolean;
	/** Whether Space activates the highlighted item (a text input types it). @default true */
	spaceActivates?: boolean;
	/** Whether Enter and Space open the closed list. @default true */
	enterSpaceOpen?: boolean;
	/** Whether typing a label highlights its item (a text input filters instead). @default true */
	typeahead?: boolean;
	/** Whether clicking the trigger of the open list closes it. @default true */
	triggerClickCloses?: boolean;
	/** Rules the fixture can't satisfy in the axe check, each with the reason. */
	axe?: AxeOptions;
};

const ITEMS = Array.from({ length: 12 }, (_, index) => `Item ${index}`);
const ITEM_HEIGHT = 30;
const LIST_HEIGHT = 100;

/** Runs the list suite for the list popup `name` (`"Select"`). */
export function describeListConformance(name: string, setup: () => ListConformanceSetup): void {
	const {
		itemRole,
		selectable,
		restingFocus,
		modal,
		listEnd,
		focusModel = "dom",
		homeEnd = true,
		spaceActivates = true,
		enterSpaceOpen = true,
		typeahead = true,
		triggerClickCloses = true,
	} = setup();

	type RenderOptions = Partial<Omit<ListConformanceParts, "listStyle" | "itemStyle">> & {
		/** Puts the list in a form with a submit button; its submit calls this. */
		onSubmit?: () => void;
		/** Puts the list in an open modal dialog. */
		inDialog?: boolean;
	};

	function renderList({ onSubmit, inDialog, ...options }: RenderOptions = {}) {
		const props = setup().props({
			items: ITEMS,
			disabledItems: [],
			...options,
			listStyle: `height: ${LIST_HEIGHT}px; max-height: none; overflow-y: auto; padding: 0`,
			itemStyle: `height: ${ITEM_HEIGHT}px; box-sizing: border-box; margin: 0`,
		});
		if (inDialog) {
			return render(ConformanceListDialog, { demo: setup().demo, demoProps: props });
		}
		return onSubmit
			? render(ConformanceListForm, { demo: setup().demo, demoProps: props, onsubmit: onSubmit })
			: render(setup().demo, props);
	}

	const trigger = () => page.getByTestId("trigger");
	// Found when an open popup hides the page from assistive technology (a typeable combobox).
	const outside = () => page.getByRole("button", { name: setup().outside, includeHidden: true });
	const before = () => page.getByRole("button", { name: "Before", includeHidden: true });
	const item = (index: number) => page.getByRole(itemRole, { name: ITEMS[index], exact: true });
	const items = () => page.getByRole(itemRole).elements();

	function highlightedIndex() {
		const highlighted = items().filter((element) => element.hasAttribute("data-highlighted"));
		if (highlighted.length > 1) {
			throw new Error(`List conformance: ${highlighted.length} items are highlighted.`);
		}
		return highlighted.length ? ITEMS.indexOf(highlighted[0]!.textContent?.trim() ?? "") : -1;
	}

	const highlightedText = () =>
		items()
			.find((element) => element.hasAttribute("data-highlighted"))
			?.textContent?.trim();

	function focusOwner() {
		const active = document.activeElement;
		if (active === trigger().element()) {
			return "trigger";
		}
		if (items().some((element) => element.contains(active))) {
			return "item";
		}
		return page.getByTestId("popup").query()?.contains(active) ? "popup" : "outside";
	}

	function isFullyVisible(element: Element) {
		const itemRect = element.getBoundingClientRect();
		const listRect = page.getByTestId("list").element().getBoundingClientRect();
		return itemRect.top >= listRect.top - 1 && itemRect.bottom <= listRect.bottom + 1;
	}

	/** Past the opening's focus and scroll work, which the list schedules in animation frames. */
	async function frames() {
		await nextFrame();
		await nextFrame();
	}

	async function waitForOpen() {
		await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
		await expect.element(page.getByRole(itemRole).first()).toBeVisible();
		await frames();
	}

	async function waitForClosed() {
		await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
	}

	/**
	 * Moves focus to the trigger from a script: a click would open the list, and a Tab starts
	 * wherever an earlier test left the browser's starting point.
	 */
	async function focusTrigger() {
		(trigger().element() as HTMLElement).focus();
		await expect.element(trigger()).toHaveFocus();
	}

	async function openWithPointer() {
		await userEvent.click(trigger());
		await waitForOpen();
	}

	async function openWithKeyboard() {
		await focusTrigger();
		await userEvent.keyboard("{ArrowDown}");
		await waitForOpen();
		await expect.poll(() => highlightedIndex()).not.toBe(-1);
		return highlightedIndex();
	}

	/** Focus is on the item at `index`, or stays on the trigger, which points at the item. */
	async function expectFocusOnItem(index: number) {
		if (focusModel === "dom") {
			await expect.element(item(index)).toHaveFocus();
			return;
		}
		const id = item(index).element().id;
		await expect.element(trigger()).toHaveAttribute("aria-activedescendant", id);
		await expect.element(trigger()).toHaveFocus();
	}

	/** No item is highlighted, and none is announced as the active descendant either. */
	async function expectNoHighlight() {
		await expect.poll(() => highlightedIndex()).toBe(-1);
		if (focusModel === "virtual") {
			await expect.element(trigger()).not.toHaveAttribute("aria-activedescendant");
		}
	}

	/** Where the highlight lands after moving past an end of a list of `count` items. */
	function pastEnd(edge: "first" | "last", count: number) {
		if (listEnd === "escape") {
			return -1;
		}
		if (listEnd === "wrap") {
			return edge === "first" ? count - 1 : 0;
		}
		return edge === "first" ? 0 : count - 1;
	}

	async function navigateTo(from: number, to: number) {
		const key = to > from ? "{ArrowDown}" : "{ArrowUp}";
		for (let i = 0; i < Math.abs(to - from); i += 1) {
			await userEvent.keyboard(key);
		}
		await expect.poll(() => highlightedIndex()).toBe(to);
	}

	/** Spies on the items' clicks and the root's `onValueChange`, as `renderList` options. */
	function createSpies() {
		const activated: string[] = [];
		const onValueChange = vi.fn();
		return {
			activated,
			onValueChange,
			options: {
				root: selectable ? { onValueChange } : undefined,
				onItemClick: (event: MouseEvent) => {
					activated.push((event.currentTarget as HTMLElement).textContent?.trim() ?? "");
				},
			} satisfies RenderOptions,
			expectNothingCommitted() {
				expect(activated).toEqual([]);
				expect(onValueChange).not.toHaveBeenCalled();
			},
		};
	}

	describe(`${name} list conformance`, () => {
		describe("axe", () => {
			it("has no axe violations while open with an item highlighted", async () => {
				await renderList({ disabledItems: [ITEMS[3]!] });
				await navigateTo(await openWithKeyboard(), 2);
				await expectNoAxeViolations(document.body, setup().axe);
			});
		});

		// WebKit: a hover is a motionless mousemove there, which list navigation ignores
		// (`isStationaryWebKitPointer`), so the item never highlights.
		describe.skipIf(server.browser === "webkit")("pointer", () => {
			it("highlights and focuses the hovered item", async () => {
				await renderList();
				await openWithPointer();

				await userEvent.hover(item(2));

				await expect.poll(() => highlightedIndex()).toBe(2);
				await expectFocusOnItem(2);
			});

			it("clears the highlight when the pointer leaves the list without leaving focus on an item", async () => {
				const spies = createSpies();
				await renderList(spies.options);
				await openWithPointer();
				await userEvent.hover(item(1));
				await expect.poll(() => highlightedIndex()).toBe(1);

				await userEvent.hover(outside(), { force: true });

				await expectNoHighlight();
				// A focused item that no longer looks highlighted would still respond to Enter.
				await expect.poll(() => focusOwner()).toBe(restingFocus);
				await userEvent.keyboard("{Enter}");
				await frames();
				spies.expectNothingCommitted();
			});

			it("continues keyboard navigation from the hovered item", async () => {
				await renderList();
				await openWithPointer();
				await userEvent.hover(item(4));
				await expect.poll(() => highlightedIndex()).toBe(4);

				await userEvent.keyboard("{ArrowDown}");

				await expect.poll(() => highlightedIndex()).toBe(5);
				await expectFocusOnItem(5);
			});

			it("activates the hovered item with Enter", async () => {
				const spies = createSpies();
				await renderList(spies.options);
				await openWithPointer();
				await userEvent.hover(item(6));
				await expectFocusOnItem(6);

				await userEvent.keyboard("{Enter}");

				await waitForClosed();
				expect(spies.activated).toEqual([ITEMS[6]]);
				// `onValueChange` is only passed to selectable lists.
				expect(spies.onValueChange.mock.calls.map(([value]) => value)).toEqual(
					selectable ? [ITEMS[6]] : [],
				);
			});

			it("lets the pointer take the highlight back after keyboard navigation", async () => {
				await renderList();
				await navigateTo(await openWithKeyboard(), 3);

				await userEvent.hover(item(1));

				await expect.poll(() => highlightedIndex()).toBe(1);
				await expectFocusOnItem(1);
			});

			it("keeps the highlight when a touch scroll starts on the highlighted item", async () => {
				await renderList();
				await openWithPointer();
				await userEvent.hover(item(2));
				await expect.poll(() => highlightedIndex()).toBe(2);

				// Dispatched: no real input touches. The browser takes the touch over for scrolling,
				// cancels the pointer, and it leaves.
				const touched = item(2).element();
				dispatch(touched, "pointerdown", { pointerType: "touch" });
				dispatch(touched, "pointercancel", { pointerType: "touch" });
				dispatch(touched, "pointerleave", {
					pointerType: "touch",
					relatedTarget: outside().element(),
				});
				await frames();

				expect(highlightedIndex()).toBe(2);
			});

			it("keeps the highlight when the pointer moves straight onto content inside another item", async () => {
				await renderList();
				await openWithPointer();
				await userEvent.hover(item(1));
				await expect.poll(() => highlightedIndex()).toBe(1);

				const nextItemContent = item(2).element().firstElementChild;
				expect(nextItemContent).toBeInstanceOf(HTMLElement);
				// Dispatched: a real move onto the content passes over the item's own edge first.
				dispatch(item(1), "pointerleave", { pointerType: "mouse", relatedTarget: nextItemContent });
				await frames();

				expect(highlightedIndex()).toBe(1);
			});

			it("clears the highlight when the pointer leaves an item to outside the document", async () => {
				await renderList();
				await openWithPointer();
				await userEvent.hover(item(1));
				await expect.poll(() => highlightedIndex()).toBe(1);

				// Dispatched: a real pointer can't leave the page.
				dispatch(item(1), "pointerleave", { pointerType: "mouse", relatedTarget: null });
				await frames();

				expect(highlightedIndex()).toBe(-1);
			});

			it("does not activate a disabled item", async () => {
				const onItemClick = vi.fn();
				const onValueChange = vi.fn();
				await renderList({
					root: selectable ? { onValueChange } : undefined,
					disabledItems: [ITEMS[1]!],
					onItemClick,
				});
				await openWithPointer();
				await expect.element(item(1)).toHaveAttribute("aria-disabled", "true");

				await userEvent.hover(item(1));
				await userEvent.keyboard("{Enter}");
				await frames();

				expect(onItemClick).not.toHaveBeenCalled();
				expect(onValueChange).not.toHaveBeenCalled();

				// `force`: Playwright waits for an `aria-disabled` element to be enabled before it clicks.
				await userEvent.click(item(1), { force: true });
				await frames();

				expect(onItemClick).not.toHaveBeenCalled();
				expect(onValueChange).not.toHaveBeenCalled();
				await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
				await expect.element(item(1)).not.toHaveAttribute("data-selected");

				// An enabled item must reach the same callbacks, so disconnected handlers cannot pass.
				await userEvent.click(item(2));
				expect(onItemClick).toHaveBeenCalledTimes(1);
				// `onValueChange` is only passed to selectable lists.
				expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(
					selectable ? [ITEMS[2]] : [],
				);
			});

			it("ignores right clicks on the trigger and on items", async () => {
				const spies = createSpies();
				await renderList(spies.options);

				await userEvent.click(trigger(), { button: "right" });
				await frames();
				await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

				await openWithPointer();
				await userEvent.click(item(2), { button: "right" });
				await frames();

				await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
				spies.expectNothingCommitted();
			});

			it("keeps the keyboard highlight while the list scrolls under a resting pointer", async () => {
				// Chromium fires boundary events (but no `mousemove`) as items move under a still
				// pointer, and WebKit fires a zero-movement `mousemove`. Neither is the user pointing.
				await renderList();
				await openWithPointer();
				await userEvent.hover(item(1));
				await expect.poll(() => highlightedIndex()).toBe(1);

				await navigateTo(1, 9);
				await frames();

				expect(highlightedIndex()).toBe(9);
			});

			it("does not scroll the list when hovering a partially visible item at either edge", async () => {
				await renderList();
				await openWithPointer();
				const list = page.getByTestId("list").element();
				expect(list.scrollTop).toBe(0);

				// Item 3 spans 90-120px, so only its top 10px are visible.
				moveOnto(item(3).element());
				await expect.poll(() => highlightedIndex()).toBe(3);
				await frames();
				expect(list.scrollTop).toBe(0);

				// Item 1 spans 30-60px, so only its bottom 15px are visible.
				list.scrollTop = 45;
				await nextFrame();
				moveOnto(item(1).element());
				await expect.poll(() => highlightedIndex()).toBe(1);
				await frames();
				expect(list.scrollTop).toBe(45);
			});
		});

		describe("opening", () => {
			it("starts without a highlight after a pointer opening", async () => {
				await renderList();
				await openWithPointer();

				await expectNoHighlight();
				expect(focusOwner()).toBe(restingFocus);

				await userEvent.keyboard("{ArrowDown}");
				await expect.poll(() => highlightedIndex()).toBe(0);
				await expectFocusOnItem(0);
			});

			it("opens on the first item with ArrowDown", async () => {
				await renderList();
				await focusTrigger();

				await userEvent.keyboard("{ArrowDown}");
				await waitForOpen();

				await expect.poll(() => highlightedIndex()).toBe(0);
				await expectFocusOnItem(0);
			});

			it("opens on the last item with ArrowUp", async () => {
				await renderList();
				await focusTrigger();

				await userEvent.keyboard("{ArrowUp}");
				await waitForOpen();

				await expect.poll(() => highlightedIndex()).toBe(ITEMS.length - 1);
				await expectFocusOnItem(ITEMS.length - 1);
			});

			it("scrolls the last item into view when opening with ArrowUp", async () => {
				await renderList();
				await focusTrigger();

				await userEvent.keyboard("{ArrowUp}");
				await waitForOpen();

				await expect.poll(() => isFullyVisible(item(ITEMS.length - 1).element())).toBe(true);
			});

			it("opens past a disabled first item", async () => {
				await renderList({ disabledItems: [ITEMS[0]!] });

				const start = await openWithKeyboard();

				expect(start).toBe(1);
			});

			it.skipIf(!enterSpaceOpen).each([
				["Enter", "{Enter}"],
				["Space", " "],
			])("opens with %s without activating an item", async (_name, key) => {
				const spies = createSpies();
				await renderList(spies.options);
				await focusTrigger();

				await userEvent.keyboard(key);
				await waitForOpen();
				await frames();

				await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
				spies.expectNothingCommitted();
				await expect.poll(() => highlightedIndex()).toBe(0);
				await expectFocusOnItem(0);
			});

			it("starts fresh when reopened after Escape", async () => {
				await renderList();
				await navigateTo(await openWithKeyboard(), 7);
				await userEvent.keyboard("{Escape}");
				await waitForClosed();

				await openWithPointer();

				await expectNoHighlight();
			});

			if (selectable) {
				it.each([
					["ArrowDown", "{ArrowDown}"],
					["ArrowUp", "{ArrowUp}"],
				])("opens on the selected item with %s", async (_name, key) => {
					await renderList({ root: { defaultValue: ITEMS[8] } });
					await focusTrigger();

					await userEvent.keyboard(key);
					await waitForOpen();

					await expect.poll(() => highlightedIndex()).toBe(8);
				});

				it("marks only the selected item as selected", async () => {
					await renderList({ root: { defaultValue: ITEMS[8] } });
					await openWithPointer();

					await expect.element(item(8)).toHaveAttribute("aria-selected", "true");
					await expect.element(item(2)).toHaveAttribute("aria-selected", "false");
				});

				it("reveals and highlights the selected item when opening", async () => {
					await renderList({ root: { defaultValue: ITEMS[8] } });
					await openWithPointer();

					await expect.poll(() => isFullyVisible(item(8).element())).toBe(true);
					await expect.poll(() => highlightedIndex()).toBe(8);
				});
			}
		});

		describe("keyboard", () => {
			afterEach(() => {
				vi.useRealTimers();
			});

			it("moves the highlight one item at a time with the arrow keys", async () => {
				await renderList();
				const start = await openWithKeyboard();

				await userEvent.keyboard("{ArrowDown}");
				await expect.poll(() => highlightedIndex()).toBe(start + 1);

				await userEvent.keyboard("{ArrowUp}");
				await expect.poll(() => highlightedIndex()).toBe(start);
			});

			it("moves focus along with the highlight", async () => {
				await renderList();
				const start = await openWithKeyboard();
				await expectFocusOnItem(start);

				await userEvent.keyboard("{ArrowDown}");
				await expectFocusOnItem(start + 1);

				await userEvent.keyboard("{ArrowUp}");
				await expectFocusOnItem(start);
			});

			it.each(
				spaceActivates
					? [
							["Enter", "{Enter}"],
							["Space", " "],
						]
					: [["Enter", "{Enter}"]],
			)("activates the highlighted item once with %s", async (_name, key) => {
				const spies = createSpies();
				await renderList(spies.options);
				const start = await openWithKeyboard();
				await userEvent.keyboard("{ArrowDown}");
				await expectFocusOnItem(start + 1);

				await userEvent.keyboard(key);

				await waitForClosed();
				expect(spies.activated).toEqual([ITEMS[start + 1]]);
				// `onValueChange` is only passed to selectable lists.
				expect(spies.onValueChange.mock.calls.map(([value]) => value)).toEqual(
					selectable ? [ITEMS[start + 1]] : [],
				);
				await expect.element(trigger()).toHaveFocus();
			});

			it("does not submit a surrounding form", async () => {
				const onSubmit = vi.fn();
				await renderList({ onSubmit });

				await openWithPointer();
				await userEvent.keyboard("{Escape}");
				await waitForClosed();
				if (enterSpaceOpen) {
					await focusTrigger();
					await userEvent.keyboard("{Enter}");
					await waitForOpen();
					await userEvent.keyboard("{Escape}");
					await waitForClosed();
				}
				const start = await openWithKeyboard();
				await navigateTo(start, start + 1);
				await userEvent.keyboard("{Enter}");
				await waitForClosed();

				expect(onSubmit).not.toHaveBeenCalled();
			});

			it("stops on a disabled item while navigating", async () => {
				await renderList({ disabledItems: [ITEMS[2]!] });
				const start = await openWithKeyboard();
				expect(start).toBe(0);

				await navigateTo(0, 1);
				await userEvent.keyboard("{ArrowDown}");
				await expect.poll(() => highlightedIndex()).toBe(2);

				await userEvent.keyboard("{ArrowUp}");
				await expect.poll(() => highlightedIndex()).toBe(1);
			});

			it.skipIf(!homeEnd)(
				"moves the highlight to the last and first items with End and Home",
				async () => {
					await renderList();
					await openWithKeyboard();

					await userEvent.keyboard("{End}");
					await expect.poll(() => highlightedIndex()).toBe(ITEMS.length - 1);

					await userEvent.keyboard("{Home}");
					await expect.poll(() => highlightedIndex()).toBe(0);
				},
			);

			it.skipIf(!homeEnd)(
				"scrolls the last and first items into view with End and Home",
				async () => {
					await renderList();
					await openWithKeyboard();

					await userEvent.keyboard("{End}");
					await expect.poll(() => isFullyVisible(item(ITEMS.length - 1).element())).toBe(true);

					await userEvent.keyboard("{Home}");
					await expect.poll(() => isFullyVisible(item(0).element())).toBe(true);
				},
			);

			it.skipIf(!homeEnd)("moves to disabled ends with End and Home", async () => {
				await renderList({ disabledItems: [ITEMS[0]!, ITEMS[ITEMS.length - 1]!] });
				await openWithKeyboard();

				await userEvent.keyboard("{End}");
				await expect.poll(() => highlightedIndex()).toBe(ITEMS.length - 1);

				await userEvent.keyboard("{Home}");
				await expect.poll(() => highlightedIndex()).toBe(0);
			});

			it("scrolls the highlighted item into view in both directions, only as far as needed", async () => {
				await renderList();
				const start = await openWithKeyboard();
				const list = page.getByTestId("list").element();

				await navigateTo(start, 8);
				await expect.poll(() => isFullyVisible(item(8).element())).toBe(true);

				// Moving to an item that is already visible doesn't scroll.
				const scrollTop = list.scrollTop;
				await navigateTo(8, 7);
				await frames();
				expect(list.scrollTop).toBe(scrollTop);

				// Moving one item past the edge scrolls by about one item, rather than recentering.
				await navigateTo(7, 9);
				await expect.poll(() => isFullyVisible(item(9).element())).toBe(true);
				expect(list.scrollTop - scrollTop).toBeLessThanOrEqual(ITEM_HEIGHT + 1);

				await navigateTo(9, 2);
				await expect.poll(() => isFullyVisible(item(2).element())).toBe(true);
			});

			it.skipIf(!typeahead)("reveals an item reached by typing its label", async () => {
				await renderList();
				await openWithKeyboard();

				await userEvent.keyboard("Item 9");

				await expect.poll(() => highlightedIndex()).toBe(9);
				await expect.poll(() => isFullyVisible(item(9).element())).toBe(true);
			});

			it.skipIf(!typeahead)("starts a new typeahead search after a pause", async () => {
				await renderList({ items: ["Alpha", "Bravo", "Charlie"] });
				await focusTrigger();
				await userEvent.keyboard("{ArrowDown}");
				await waitForOpen();
				vi.useFakeTimers({
					toFake: [
						"setTimeout",
						"clearTimeout",
						"setInterval",
						"clearInterval",
						"Date",
						"performance",
					],
				});

				await userEvent.keyboard("b");
				await settle();
				expect(highlightedText()).toBe("Bravo");

				// Longer than the typeahead's reset delay, so `c` is a new search and not `bc`.
				vi.advanceTimersByTime(1000);
				await userEvent.keyboard("c");
				await settle();

				expect(highlightedText()).toBe("Charlie");
			});

			it("prevents the default scrolling of navigation keys", async () => {
				await renderList();
				await expectFocusOnItem(await openWithKeyboard());

				for (const key of homeEnd
					? ["ArrowDown", "ArrowUp", "End", "Home"]
					: ["ArrowDown", "ArrowUp"]) {
					const target = document.activeElement ?? document.body;
					// Dispatched: only a dispatched event tells whether a listener cancelled it.
					expect(dispatch(target, "keydown", { key })).toBe(false);
				}
			});
		});

		describe("list boundaries", () => {
			const pastEndVerb = { wrap: "wraps", stop: "stops", escape: "leaves the list" }[listEnd];

			it(`${pastEndVerb} past the first item`, async () => {
				await renderList();
				const start = await openWithKeyboard();
				expect(start).toBe(0);

				await userEvent.keyboard("{ArrowUp}");

				await expect.poll(() => highlightedIndex()).toBe(pastEnd("first", ITEMS.length));
			});

			it(`${pastEndVerb} past the last item`, async () => {
				await renderList();
				await focusTrigger();
				await userEvent.keyboard("{ArrowUp}");
				await waitForOpen();
				await expect.poll(() => highlightedIndex()).toBe(ITEMS.length - 1);

				await userEvent.keyboard("{ArrowDown}");

				await expect.poll(() => highlightedIndex()).toBe(pastEnd("last", ITEMS.length));
			});

			// Only wrapping moves the highlight to an item that may be scrolled out of view.
			it.skipIf(listEnd !== "wrap")(
				"scrolls the first item into view when wrapping past the last item",
				async () => {
					await renderList();
					await focusTrigger();
					await userEvent.keyboard("{ArrowUp}");
					await waitForOpen();
					await expect.poll(() => highlightedIndex()).toBe(ITEMS.length - 1);

					await userEvent.keyboard("{ArrowDown}");

					await expect.poll(() => isFullyVisible(item(0).element())).toBe(true);
				},
			);

			it("keeps a single item reachable", async () => {
				const spies = createSpies();
				await renderList({ ...spies.options, items: [ITEMS[0]!] });
				await openWithKeyboard();

				await userEvent.keyboard("{ArrowDown}");
				await expect.poll(() => highlightedIndex()).toBe(pastEnd("last", 1));
				// Past the end the highlight left the list: the next key brings it back.
				await userEvent.keyboard(listEnd === "escape" ? "{ArrowDown}" : "{ArrowUp}");
				await expect.poll(() => highlightedIndex()).toBe(0);

				await userEvent.keyboard("{Enter}");
				await waitForClosed();
				expect(spies.activated).toEqual([ITEMS[0]]);
			});

			it("opens and handles keys without losing focus when the list is empty", async () => {
				await renderList({ items: [] });
				await focusTrigger();

				await userEvent.keyboard("{ArrowDown}");
				await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
				await expect.poll(() => focusOwner()).toBe(restingFocus);

				await userEvent.keyboard("{ArrowDown}{ArrowUp}{Enter}");
				await frames();

				expect(focusOwner()).toBe(restingFocus);
			});

			it("does not activate anything when every item is disabled", async () => {
				const spies = createSpies();
				await renderList({ ...spies.options, disabledItems: ITEMS });
				await focusTrigger();

				await userEvent.keyboard("{ArrowDown}");
				await waitForOpen();
				await userEvent.keyboard("{ArrowDown}{ArrowUp}{Enter}");
				await frames();

				spies.expectNothingCommitted();
				expect(["trigger", "item", "popup"]).toContain(focusOwner());
			});
		});

		describe("dismissal", () => {
			it("closes only itself on Escape inside a dialog", async () => {
				await renderList({ inDialog: true });
				await openWithKeyboard();

				await userEvent.keyboard("{Escape}");

				await waitForClosed();
				expect(page.getByTestId("dialog").element()).toBeVisible();

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => {
					expect(page.getByTestId("dialog").query()).toBe(null);
				});
			});

			it("closes on Escape without committing, and keeps focus on the trigger", async () => {
				const spies = createSpies();
				await renderList(spies.options);
				const start = await openWithKeyboard();
				await navigateTo(start, start + 1);

				await userEvent.keyboard("{Escape}");

				await waitForClosed();
				await expect.element(trigger()).toHaveFocus();
				await expect.element(trigger()).not.toHaveAttribute("aria-activedescendant");
				spies.expectNothingCommitted();
			});

			it("closes on Tab without committing, and moves focus past the trigger", async () => {
				const spies = createSpies();
				await renderList(spies.options);
				const start = await openWithKeyboard();
				await navigateTo(start, start + 1);

				// A virtually focused list's input keeps focus, so the key goes to the page's Tab order.
				if (focusModel === "dom") {
					await userEvent.keyboard("{Tab}");
				} else {
					await tabOnto(outside().element());
				}

				await waitForClosed();
				await expect.element(outside()).toHaveFocus();
				spies.expectNothingCommitted();
			});

			it("closes on Shift+Tab without committing, and moves focus to the element before the popup", async () => {
				const spies = createSpies();
				await renderList(spies.options);
				const start = await openWithKeyboard();
				await navigateTo(start, start + 1);

				// A virtually focused list's input sits after the suite's Before button.
				if (focusModel === "dom") {
					await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
				} else {
					await tabOnto(before().element(), { backward: true });
				}

				await waitForClosed();
				// The popup follows the trigger in focus order, unless focus never left the trigger.
				if (focusModel === "dom") {
					await expect.element(trigger()).toHaveFocus();
				} else {
					await expect.poll(() => focusOwner()).toBe("outside");
				}
				spies.expectNothingCommitted();
			});

			// WebKit: a hover is a motionless mousemove there, which list navigation ignores
			// (`isStationaryWebKitPointer`), so the item never highlights.
			it.skipIf(server.browser === "webkit")(
				"closes on an outside press without committing",
				async () => {
					const spies = createSpies();
					await renderList(spies.options);
					await openWithPointer();
					await userEvent.hover(item(1));
					await expect.poll(() => highlightedIndex()).toBe(1);

					// `force` presses where the button is, even when the open list covers the page.
					await userEvent.click(outside(), { force: true });

					await waitForClosed();
					spies.expectNothingCommitted();
				},
			);

			it(`closes on a real outside click ${modal ? "that the page underneath does not receive" : "that reaches the page underneath"}`, async () => {
				const onOutsideClick = vi.fn();
				await renderList();
				outside().element().addEventListener("click", onOutsideClick);
				await openWithPointer();

				// `force` clicks at the button's position even when a backdrop covers it.
				await userEvent.click(outside(), { force: true });

				await waitForClosed();
				expect(onOutsideClick).toHaveBeenCalledTimes(modal ? 0 : 1);
			});

			it.skipIf(!triggerClickCloses)("closes when the trigger is clicked again", async () => {
				await renderList();
				await openWithPointer();

				await userEvent.click(trigger());

				await waitForClosed();
				await frames();
				await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			});
		});
	});
}
