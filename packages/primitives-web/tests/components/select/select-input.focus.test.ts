// Focus in a filterable select: Tab and Shift+Tab out of the input, presses on the popup that keep
// the input focused, Escape inside a Dialog, a screen reader's focus on the list and its presses,
// and WebKit's pass through the popup when an arrow returns to the input.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { dispatch, moveOnto, screenReaderPress } from "../../kit/kit-events.js";
import { injectStyle } from "../../kit/kit-style.js";
import SelectFilterable from "./fixtures/select-filterable.svelte";

const trigger = () => page.getByTestId("trigger");
const input = () => page.getByRole("searchbox", { name: "Filter countries" });
const option = (name: string) => page.getByRole("option", { name, exact: true });
const dialog = () => page.getByRole("dialog");
const listbox = () => page.getByRole("listbox");
const optionTexts = () =>
	page
		.getByRole("option")
		.elements()
		.map((each) => each.textContent);

/** Renders the select open and waits for the input's focus. */
async function renderOpen(
	rootProps: Record<string, unknown> = {},
	props: Record<string, unknown> = {},
) {
	await render(SelectFilterable, { ...props, rootProps: { defaultOpen: true, ...rootProps } });
	await expect.element(input()).toHaveFocus();
}

describe("Select.Input", () => {
	describe("Tab and Shift+Tab", () => {
		it.each([
			{ name: "modal", modal: true },
			{ name: "non-modal", modal: false },
		])("closes and moves focus past the popup on Tab from a $name select", async ({ modal }) => {
			await render(SelectFilterable, {
				rootProps: { modal },
				providerProps: { defaultValue: "a" },
			});
			(trigger().element() as HTMLElement).focus();
			await userEvent.keyboard("{Enter}");
			await expect.element(input()).toHaveFocus();

			await userEvent.keyboard("{Tab}");

			await expect.element(page.getByLabelText("After")).toHaveFocus();
			await expect.element(dialog()).not.toBeInTheDocument();
		});

		it("closes and returns focus to the trigger on Shift+Tab", async () => {
			await renderOpen();

			await userEvent.keyboard("{Shift>}{Tab}{/Shift}");

			await expect.element(dialog()).not.toBeInTheDocument();
			await expect.element(trigger()).toHaveFocus();
		});

		it("keeps focus on the input when the app cancels the Shift+Tab close", async () => {
			await renderOpen({
				onOpenChange: (_open: boolean, details: { reason: string; cancel(): void }) => {
					if (details.reason === "focus-out") {
						details.cancel();
					}
				},
			});

			await userEvent.keyboard("{Shift>}{Tab}{/Shift}");

			await expect.element(dialog()).toBeInTheDocument();
			await expect.element(input()).toHaveFocus();
		});
	});

	describe("presses in the popup", () => {
		it("keeps focus on the input when an option is pressed in multiple mode", async () => {
			await renderOpen({ multiple: true });

			await userEvent.click(option("France"));

			await expect.element(option("France")).toHaveAttribute("aria-selected", "true");
			await expect.element(input()).toHaveFocus();
		});

		it("keeps focus on the input when the list or the popup's background is pressed", async () => {
			// The empty list gets a size, so a pointer can press it.
			injectStyle('[role="listbox"] { min-height: 20px }');
			await renderOpen({}, { items: [], empty: null });

			await userEvent.click(listbox());
			await expect.element(input()).toHaveFocus();

			await userEvent.click(page.getByTestId("popup"), { position: { x: 2, y: 2 } });
			await expect.element(input()).toHaveFocus();
		});

		it("focuses the input when the pointer enters the popup or the popup takes focus", async () => {
			await renderOpen();
			const after = page.getByLabelText("After").element() as HTMLElement;
			const popup = page.getByTestId("popup").element() as HTMLElement;

			after.focus();
			moveOnto(popup);
			await expect.element(input()).toHaveFocus();

			after.focus();
			popup.focus();
			await expect.element(input()).toHaveFocus();
		});

		// Dispatched: a held button that drags onto an option, then releases there after the delay
		// a release on an option the press didn't start on waits for.
		it("keeps focus on the input after a drag selects an option", async () => {
			await render(SelectFilterable, {
				rootProps: { multiple: true, highlightItemOnHover: false },
			});
			dispatch(trigger(), "pointerdown", { pointerType: "mouse" });
			dispatch(trigger(), "mousedown", { detail: 1 });
			await expect.element(input()).toHaveFocus();
			const germany = option("Germany").element();

			dispatch(germany, "pointerenter", { pointerType: "mouse" });
			dispatch(germany, "pointermove", { pointerType: "mouse", buttons: 1, movementY: 8 });
			await new Promise((resolve) => setTimeout(resolve, 450));
			dispatch(germany, "mouseup", { detail: 1 });

			await expect.element(option("Germany")).toHaveAttribute("aria-selected", "true");
			await expect.element(input()).toHaveFocus();
		});
	});

	it("closes only the select on Escape inside a Dialog", async () => {
		await render(SelectFilterable, { inDialog: true });
		await userEvent.click(trigger());
		await expect.element(input()).toHaveFocus();
		await userEvent.keyboard("ja");

		await userEvent.keyboard("{Escape}");

		await expect.element(input()).not.toBeInTheDocument();
		await expect.element(page.getByTestId("dialog")).toBeInTheDocument();
		await expect.element(trigger()).toHaveFocus();
	});

	// Safari VoiceOver focuses the list as its cursor moves onto it, without pointer events.
	describe("a screen reader's focus on the list", () => {
		/** Opens the select and moves focus to the list from a script. */
		async function focusList(rootProps: Record<string, unknown> = {}) {
			await renderOpen(rootProps);
			(listbox().element() as HTMLElement).focus();
			await expect.element(listbox()).toHaveFocus();
		}

		it("moves the highlight in place and points the list at it", async () => {
			await focusList();
			expect(listbox().element()).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{ArrowDown}");
			await expect.element(listbox()).toHaveFocus();
			await expect
				.element(listbox())
				.toHaveAttribute("aria-activedescendant", option("Australia").element().id);

			await userEvent.keyboard("{ArrowDown}");
			await expect
				.element(listbox())
				.toHaveAttribute("aria-activedescendant", option("France").element().id);
		});

		it.each(["Enter", " "])("chooses the highlighted option with %j", async (key) => {
			const onValueChange = vi.fn();
			await focusList({ onValueChange });

			await userEvent.keyboard(`{ArrowDown}{ArrowDown}${key === " " ? " " : "{Enter}"}`);

			expect(onValueChange).toHaveBeenCalledExactlyOnceWith("fr", expect.anything());
		});

		it("jumps to the first and last options with Home and End", async () => {
			await focusList();
			await userEvent.keyboard("{ArrowDown}{End}");
			await expect.element(listbox()).toHaveFocus();
			await expect
				.element(listbox())
				.toHaveAttribute("aria-activedescendant", option("Japan").element().id);

			await userEvent.keyboard("{Home}");
			await expect
				.element(listbox())
				.toHaveAttribute("aria-activedescendant", option("Australia").element().id);
		});

		it("moves a typed character into the input", async () => {
			await focusList();

			await userEvent.keyboard("g");

			await expect.element(input()).toHaveFocus();
			await expect.element(input()).toHaveValue("g");
			await expect.poll(optionTexts).toEqual(["Germany"]);
		});

		it("moves a character typed on a focused option into the input", async () => {
			await focusList();
			(option("France").element() as HTMLElement).focus();
			await expect.element(option("France")).toHaveFocus();

			await userEvent.keyboard("g");

			await expect.element(input()).toHaveFocus();
			await expect.element(input()).toHaveValue("g");
		});

		it("returns focus to the input when the highlight steps out past the first option", async () => {
			await focusList();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(listbox()).toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{ArrowUp}");

			await expect.element(input()).toHaveFocus();
			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");
		});
	});

	// Dispatched: a screen reader's press is a 1x1, zero-pressure pointerdown and a `detail: 0` click.
	describe("a screen reader's presses", () => {
		it("opens the popup, focuses the input, and highlights the first option", async () => {
			await render(SelectFilterable);

			screenReaderPress(trigger());

			await expect.element(input()).toHaveFocus();
			await expect
				.element(input())
				.toHaveAttribute("aria-activedescendant", option("Australia").element().id);
		});

		it("highlights no option after an ordinary mouse press", async () => {
			await render(SelectFilterable);
			const target = trigger().element();

			// A real mouse press reports pressure, so it isn't a screen reader's.
			const pointer = { pointerType: "mouse", width: 1, height: 1, pressure: 0.5 };
			dispatch(target, "pointerdown", { ...pointer, detail: 1 });
			dispatch(target, "mousedown", { detail: 1 });
			dispatch(target, "mouseup", { detail: 1 });
			dispatch(target, "click", { detail: 1 });

			await expect.element(input()).toHaveFocus();
			expect(input().element()).not.toHaveAttribute("aria-activedescendant");
		});

		it("chooses an unhighlighted option pressed from the screen reader's cursor", async () => {
			const onValueChange = vi.fn();
			await render(SelectFilterable, { rootProps: { onValueChange } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await expect.element(option("France")).not.toHaveAttribute("data-highlighted");

			// Safari VoiceOver presses the option under its cursor with a bare click.
			dispatch(option("France"), "click", { detail: 0 });

			expect(onValueChange).toHaveBeenCalledExactlyOnceWith("fr", expect.anything());
			await expect.element(listbox()).not.toBeInTheDocument();
		});
	});

	// Safari VoiceOver doesn't follow a removed aria-activedescendant back to the input, so focus
	// passes through the popup first.
	it.skipIf(server.browser !== "webkit")(
		"passes focus through the popup in WebKit when an arrow returns to the input",
		async () => {
			await renderOpen();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(input()).toHaveAttribute("aria-activedescendant");
			const popup = dialog().element();
			const focused: Element[] = [];
			popup.addEventListener("focusin", (event) => focused.push(event.target as Element));

			await userEvent.keyboard("{ArrowUp}");

			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");
			expect(focused).toEqual([popup, input().element()]);
			await expect.element(input()).toHaveFocus();
		},
	);
});
