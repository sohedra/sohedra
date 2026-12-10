// The suite every filterable popup runs (Select, then Menu): the input's focus by opening input,
// explicit labels, the keyboard opening across the app's opens, Enter and Space in the input, the
// form it stays out of, focus kept on the input, and an input that ignores keys while closing.
import type { Component } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, moveOnto } from "../kit/kit-events.js";
import { nextFrame } from "../kit/kit-frames.js";
import { injectStyle } from "../kit/kit-style.js";

/** The props of a filterable popup's parts the suite sets, which a member maps onto its fixture. */
export type FilterablePopupParts = {
	/** The root's props. */
	root?: {
		onOpenChange?: (open: boolean, details: { reason: string }) => void;
		modal?: boolean;
	};
	/** Whether the popup is open, as the app holds it; `openFixed` drops the popup's own writes. */
	open?: boolean;
	openFixed?: boolean;
	/** The filter provider's props. */
	provider?: {
		autoHighlight?: boolean;
		defaultValue?: string;
		onValueChange?: (value: string, details: { reason: string }) => void;
	};
	popup?: Record<string, unknown>;
	list?: Record<string, unknown>;
	/** An `aria-label` the popup's or the list's render snippet puts on its element, not in its props. */
	renderedLabel?: { popup?: string; list?: string };
	/** The input's focus handler. */
	onInputFocus?: () => void;
	/** The "Alpha" item's click handler. */
	onAlphaClick?: () => void;
	/** Puts the popup in a form, through the portal's container; its submit calls `onSubmit`. */
	form?: boolean;
	onSubmit?: () => void;
};

/** Describes a filterable popup to the suite: its fixture, how the parts map onto it, its items' role. */
export type FilterablePopupSetup = {
	/**
	 * The filterable popup from all its parts: a trigger (`data-testid="trigger"`), an input named
	 * "Filter" in the popup, and the items "Alpha", "Beta" and "Gamma" in a list.
	 */
	// oxlint-disable-next-line typescript/no-explicit-any -- each popup's fixture has its own props
	demo: Component<any>;
	/** Maps the parts' props onto the fixture's props. */
	props: (parts: FilterablePopupParts) => Record<string, unknown>;
	/** The items' role. */
	itemRole: "option" | "menuitem";
};

/** Runs the filterable popup suite for the popup `name` (`"Select"`). */
export function describeFilterablePopupConformance(
	name: string,
	setup: () => FilterablePopupSetup,
): void {
	const { itemRole } = setup();
	const listRole = itemRole === "option" ? "listbox" : "menu";
	const trigger = () => page.getByTestId("trigger");
	const input = () => page.getByRole("searchbox", { name: "Filter" });
	const item = (label: string) => page.getByRole(itemRole, { name: label, exact: true });
	const dialog = () => page.getByRole("dialog");

	const renderPopup = (parts: FilterablePopupParts = {}) =>
		render(setup().demo, setup().props(parts));

	/** Moves focus to the trigger from a script: a click would open the popup. */
	async function focusTrigger() {
		(trigger().element() as HTMLElement).focus();
		await expect.element(trigger()).toHaveFocus();
	}

	/** Opens the popup with a click and waits for the input's focus. */
	async function openWithClick() {
		await userEvent.click(trigger());
		await expect.element(input()).toHaveFocus();
	}

	/** The id the input points at with `aria-activedescendant`, or null. */
	const activeId = () => input().element().getAttribute("aria-activedescendant");

	/** A press on the trigger by `pointerType`, as the page sees it (no real touch or pen here). */
	function pressWith(init: PointerEventInit) {
		const target = trigger().element();
		dispatch(target, "pointerdown", init);
		dispatch(target, "mousedown", { detail: 1 });
		dispatch(target, "pointerup", init);
		dispatch(target, "mouseup", { detail: 1 });
		dispatch(target, "click", { detail: 1 });
	}

	/** Holds the popup in its exit animation for the rest of the test. */
	function slowExit() {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		injectStyle(
			"@keyframes filterable-exit { to { opacity: 0 } }" +
				' [role="dialog"][data-ending-style] { animation: filterable-exit 10s linear }',
		);
	}

	describe(`${name} as a filterable popup`, () => {
		describe("the input's focus on opening", () => {
			it.each([
				{ pointerType: "mouse", focuses: true },
				{ pointerType: "touch", focuses: false },
				{ pointerType: "pen", focuses: false },
			])(
				"focuses the input only for a mouse opening: $pointerType",
				async ({ pointerType, focuses }) => {
					const onInputFocus = vi.fn();
					await renderPopup({ onInputFocus });
					await focusTrigger();

					pressWith({ pointerType });

					await expect.element(input()).toBeInTheDocument();
					await nextFrame();
					await expect.poll(() => input().element().matches(":focus")).toBe(focuses);
					expect(onInputFocus.mock.calls.length > 0).toBe(focuses);
					expect(activeId()).toBe(null);
				},
			);

			it("focuses the input when a screen reader's touch press opens the popup", async () => {
				await renderPopup();
				await focusTrigger();

				// iOS VoiceOver presses with a touch under a pixel wide, with no pressure.
				pressWith({ pointerType: "touch", width: 0.333, height: 0.333, pressure: 0 });

				await expect.element(input()).toHaveFocus();
			});
		});

		describe("labels", () => {
			it.each([
				{ name: "the popup's props", part: "popup", rendered: false },
				{ name: "the popup's rendered element", part: "popup", rendered: true },
				{ name: "the list's props", part: "list", rendered: false },
				{ name: "the list's rendered element", part: "list", rendered: true },
			] as const)(
				"takes an explicit label from $name over the trigger's",
				async ({ part, rendered }) => {
					await renderPopup(
						rendered
							? { renderedLabel: { [part]: "Explicit" } }
							: { [part]: { "aria-label": "Explicit" } },
					);
					await userEvent.click(trigger());

					const element = page.getByRole(part === "popup" ? "dialog" : listRole, {
						name: "Explicit",
					});
					await expect.element(element).toBeInTheDocument();
					await expect.element(element).not.toHaveAttribute("aria-labelledby");
				},
			);
		});

		describe("the app's open", () => {
			it("highlights nothing when the app opens it again after a keyboard opening", async () => {
				const screen = await renderPopup();
				await focusTrigger();
				await userEvent.keyboard("{ArrowDown}");
				await expect.element(input()).toHaveFocus();
				await expect
					.element(input())
					.toHaveAttribute("aria-activedescendant", item("Alpha").element().id);

				await screen.rerender(setup().props({ open: false }));
				await expect.element(input()).not.toBeInTheDocument();
				await screen.rerender(setup().props({ open: true }));

				await expect.element(input()).toBeInTheDocument();
				await nextFrame();
				expect(activeId()).toBe(null);
			});

			it("highlights nothing when the app opens it after declining a keyboard opening", async () => {
				const screen = await renderPopup({ open: false, openFixed: true });
				await focusTrigger();
				await userEvent.keyboard("{ArrowDown}");
				await nextFrame();
				expect(dialog().query()).toBe(null);

				await screen.rerender(setup().props({ open: true, openFixed: true }));

				await expect.element(input()).toBeInTheDocument();
				await nextFrame();
				expect(activeId()).toBe(null);
			});
		});

		describe("a surrounding form", () => {
			it("isn't submitted by Enter while no item is highlighted", async () => {
				const onSubmit = vi.fn();
				await renderPopup({ form: true, onSubmit });
				await openWithClick();
				expect(input().element().closest("form")).not.toBe(null);
				await userEvent.keyboard("zz");
				expect(activeId()).toBe(null);

				await userEvent.keyboard("{Enter}");

				expect(onSubmit).not.toHaveBeenCalled();
			});

			// Safari skips contacts AutoFill only for a field whose name says "search".
			it("names the input search and leaves it out of the form", async () => {
				await renderPopup({ form: true });
				await openWithClick();
				const element = input().element() as HTMLInputElement;
				const form = element.closest("form");
				expect(form).not.toBe(null);
				await userEvent.keyboard("zz");
				await expect.element(input()).toHaveValue("zz");

				expect(element).toHaveAttribute("name", "search");
				expect(element.form).toBe(null);
				expect([...new FormData(form!).values()]).not.toContain("zz");
			});
		});

		it("keeps the automatic highlight when typing moves it from under the pointer", async () => {
			await renderPopup({ provider: { autoHighlight: true } });
			await openWithClick();
			await userEvent.keyboard("a");
			const gamma = item("Gamma").element();
			// Dispatched with a movement: WebKit's hover from Playwright reports none.
			moveOnto(gamma);
			await expect.element(input()).toHaveAttribute("aria-activedescendant", gamma.id);

			// Only Gamma matches, so it moves to the top, away from the resting pointer.
			await userEvent.keyboard("m");
			await expect.element(item("Alpha")).not.toBeInTheDocument();
			dispatch(gamma, "pointerleave", { pointerType: "mouse" });

			await expect.element(input()).toHaveAttribute("aria-activedescendant", gamma.id);
		});

		describe("Space in the input", () => {
			/** Opens, types `query`, and highlights Alpha with ArrowDown. */
			async function highlightAlpha(query = "") {
				await openWithClick();
				await userEvent.keyboard(`${query}{ArrowDown}`);
				await expect
					.element(input())
					.toHaveAttribute("aria-activedescendant", item("Alpha").element().id);
			}

			it("activates the highlighted item while the input is empty", async () => {
				const onAlphaClick = vi.fn();
				await renderPopup({ onAlphaClick });
				await highlightAlpha();

				await userEvent.keyboard(" ");

				expect(onAlphaClick).toHaveBeenCalledTimes(1);
				await expect.element(dialog()).not.toBeInTheDocument();
			});

			it("does nothing while the input is empty and no item is highlighted", async () => {
				const onAlphaClick = vi.fn();
				await renderPopup({ onAlphaClick });
				await openWithClick();
				expect(activeId()).toBe(null);

				await userEvent.keyboard(" ");

				await expect.element(input()).toHaveValue("");
				expect(onAlphaClick).not.toHaveBeenCalled();
				await expect.element(dialog()).toBeVisible();
			});

			it("types into the input once it has text, even with an item highlighted", async () => {
				const onAlphaClick = vi.fn();
				await renderPopup({ onAlphaClick });
				await highlightAlpha("al");

				await userEvent.keyboard(" ");

				await expect.element(input()).toHaveValue("al ");
				expect(onAlphaClick).not.toHaveBeenCalled();
			});
		});

		describe("focus on the list", () => {
			it("returns to the input when a press focuses the list", async () => {
				await renderPopup();
				await openWithClick();
				const list = page.getByRole(listRole).element() as HTMLElement;
				// A press on content that isn't an item, such as a group label, focuses the list.
				expect(list).toHaveAttribute("tabindex");

				dispatch(list, "pointerdown");
				list.focus();

				await expect.element(input()).toHaveFocus();
			});

			it("returns to the input when a touch press focuses the list after the touch ends", async () => {
				await renderPopup();
				await openWithClick();
				const list = page.getByRole(listRole).element() as HTMLElement;

				dispatch(list, "pointerdown", { pointerType: "touch" });
				dispatch(list, "pointerup", { pointerType: "touch" });
				// The compatibility mousedown, which focuses the list, comes after the touch ends.
				await new Promise((resolve) => setTimeout(resolve, 20));
				list.focus();

				await expect.element(input()).toHaveFocus();
			});

			it("stays on the list when a screen reader moves focus there from the input", async () => {
				await renderPopup();
				await openWithClick();
				const list = page.getByRole(listRole);

				// Safari VoiceOver focuses the list as its cursor moves onto it, without a pointer.
				(list.element() as HTMLElement).focus();

				await expect.element(list).toHaveFocus();
			});

			it("stays on the list when the input didn't have focus", async () => {
				await renderPopup();
				await openWithClick();
				const list = page.getByRole(listRole);
				// A touch opening leaves the input unfocused, so the on-screen keyboard stays down.
				(input().element() as HTMLElement).blur();

				(list.element() as HTMLElement).focus();

				await expect.element(list).toHaveFocus();
			});
		});

		// A closing popup is inert and focus is back on the trigger, so its input gets its keys and
		// text from a script here.
		describe("while the popup animates out", () => {
			/** The closing popup's input, which the accessibility tree no longer holds. */
			const closingInput = () => document.querySelector<HTMLInputElement>('[role="searchbox"]')!;

			/** Opens with ArrowDown, then closes with Escape; the popup stays in its exit. */
			async function openAndClose() {
				await focusTrigger();
				await userEvent.keyboard("{ArrowDown}");
				await expect.element(input()).toHaveFocus();
				await expect.element(input()).toHaveAttribute("aria-activedescendant");
				await userEvent.keyboard("{Escape}");
				await expect.element(dialog()).toHaveAttribute("data-ending-style");
				expect(closingInput().closest("[inert]")).not.toBe(null);
			}

			it.each(["ArrowDown", "ArrowUp", "Enter", "End"])("ignores %s in the input", async (key) => {
				slowExit();
				const onOpenChange = vi.fn();
				const onAlphaClick = vi.fn();
				await renderPopup({ root: { onOpenChange }, onAlphaClick });
				await openAndClose();
				const highlighted = activeId();

				dispatch(closingInput(), "keydown", { key });

				expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
				expect(onAlphaClick).not.toHaveBeenCalled();
				await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
				expect(activeId()).toBe(highlighted);
			});

			it.each([
				{ name: "an empty query", query: "", matches: 3 },
				{ name: "a query", query: "al", matches: 1 },
			])("ignores text typed in the input with $name", async ({ query, matches }) => {
				slowExit();
				const onValueChange = vi.fn();
				await renderPopup({ provider: { defaultValue: query, onValueChange } });
				await openAndClose();
				// The closing popup keeps showing the query it closed with.
				expect(closingInput()).toHaveValue(query);
				const items = () => document.querySelectorAll(`[role="${itemRole}"]`);
				expect(items()).toHaveLength(matches);
				const before = onValueChange.mock.calls.map(([value, details]) => [value, details.reason]);

				closingInput().value = `${query}m`;
				dispatch(closingInput(), "input");

				expect(onValueChange.mock.calls.map(([value, details]) => [value, details.reason])).toEqual(
					before,
				);
				expect(closingInput()).toHaveValue(query);
				expect(items()).toHaveLength(matches);
			});
		});

		describe("keys on the trigger while open", () => {
			/** Opens with a click, then moves focus back to the trigger. */
			async function openAndFocusTrigger() {
				await openWithClick();
				await focusTrigger();
				expect(activeId()).toBe(null);
			}

			it("moves focus to the input and highlights once for an arrow", async () => {
				await renderPopup({ root: { modal: false } });
				await openAndFocusTrigger();

				await userEvent.keyboard("{ArrowDown}");

				await expect.element(input()).toHaveFocus();
				await expect
					.element(input())
					.toHaveAttribute("aria-activedescendant", item("Alpha").element().id);
			});

			it("moves typing into the input", async () => {
				await renderPopup({ root: { modal: false } });
				await openAndFocusTrigger();

				await userEvent.keyboard("b");

				await expect.element(input()).toHaveFocus();
				await expect.element(input()).toHaveValue("b");
				expect(
					page
						.getByRole(itemRole)
						.all()
						.map((each) => each.element().textContent),
				).toEqual(["Beta"]);
			});
		});
	});
}
