// Select.Input's keys: the highlight an opening starts on, arrows through the filtered options and
// back to the input, autoHighlight, onItemHighlighted while filtering, read-only and disabled
// options, and typing on the closed trigger, which selects as a plain select does.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, moveOnto } from "../../kit/kit-events.js";
import { injectStyle } from "../../kit/kit-style.js";
import SelectFilterable from "./fixtures/select-filterable.svelte";

const trigger = () => page.getByTestId("trigger");
const input = () => page.getByRole("searchbox", { name: "Filter countries" });
const option = (name: string) => page.getByRole("option", { name, exact: true });
const dialog = () => page.getByRole("dialog");
const optionTexts = () =>
	page
		.getByRole("option")
		.elements()
		.map((each) => each.textContent);

/** Moves focus to the trigger from a script: a click would open the popup. */
async function focusTrigger() {
	(trigger().element() as HTMLElement).focus();
	await expect.element(trigger()).toHaveFocus();
}

/** Expects the input to point at the option named `name`. */
async function expectHighlight(name: string) {
	await expect.element(input()).toHaveAttribute("aria-activedescendant", option(name).element().id);
}

describe("Select.Input", () => {
	describe("the highlight an opening starts on", () => {
		it.each([
			{ key: "ArrowDown", position: "first", name: "Australia" },
			{ key: "ArrowUp", position: "last", name: "Japan" },
		])("is the $position option when $key opens the popup", async ({ key, name }) => {
			await render(SelectFilterable);
			await focusTrigger();
			await userEvent.keyboard(`{${key}}`);

			await expect.element(input()).toHaveFocus();
			await expectHighlight(name);
		});

		it("is the first option when Enter opens the popup", async () => {
			await render(SelectFilterable);
			await focusTrigger();
			await userEvent.keyboard("{Enter}");

			await expect.element(input()).toHaveFocus();
			await expectHighlight("Australia");
			await expect.element(option("Australia")).toHaveAttribute("data-highlighted");
		});

		it("is the selected option for a keyboard opening, and the arrows go on from it", async () => {
			await render(SelectFilterable, { rootProps: { defaultValue: "de" } });
			await focusTrigger();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(input()).toHaveFocus();
			await expectHighlight("Germany");

			await userEvent.keyboard("{ArrowDown}");

			await expectHighlight("Japan");
		});

		it("is the selected option for a pointer opening", async () => {
			await render(SelectFilterable, { rootProps: { defaultValue: "de" } });
			await userEvent.click(trigger());

			await expect.element(input()).toHaveFocus();
			await expect.element(option("Germany")).toHaveAttribute("data-highlighted");
			await expectHighlight("Germany");
		});

		it("brings the selected option into view", async () => {
			const many = Array.from({ length: 60 }, (_, index) => ({
				value: `c${index}`,
				label: `Country ${index}`,
			}));
			await render(SelectFilterable, {
				rootProps: { defaultValue: "c50" },
				items: many,
				listProps: { style: "max-height: 100px; overflow: auto" },
				itemProps: { style: "height: 20px" },
			});
			await userEvent.click(trigger());

			await expect.element(option("Country 50")).toBeInTheDocument();
			const list = page.getByTestId("list").element();
			await expect.poll(() => list.scrollTop).toBeGreaterThan(0);
			const listRect = list.getBoundingClientRect();
			const selectedRect = option("Country 50").element().getBoundingClientRect();
			expect(selectedRect.top).toBeGreaterThanOrEqual(listRect.top);
			expect(selectedRect.bottom).toBeLessThanOrEqual(listRect.bottom);
		});
	});

	describe("arrows", () => {
		it("start from the first visible option once typing changed the options", async () => {
			await render(SelectFilterable, { rootProps: { defaultValue: "de" } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();

			// The selected option was third; the arrows mustn't start from there.
			await userEvent.keyboard("j");
			await expect.poll(optionTexts).toHaveLength(1);
			await userEvent.keyboard("{ArrowDown}");
			await expectHighlight("Japan");

			await userEvent.keyboard("{Backspace}a");
			await expect.poll(optionTexts).toHaveLength(4);
			await userEvent.keyboard("{ArrowDown}");
			await expectHighlight("Australia");
			await userEvent.keyboard("{ArrowUp}{ArrowUp}");
			await expectHighlight("Japan");
		});

		it("return to the input with ArrowUp from the first option", async () => {
			await render(SelectFilterable);
			await focusTrigger();
			await userEvent.keyboard("{Enter}");
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");
			await expectHighlight("France");
			await expect.element(input()).not.toHaveAttribute("data-highlighted");

			await userEvent.keyboard("{ArrowUp}{ArrowUp}");

			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");
			await expect.element(input()).toHaveFocus();
			await expect.element(input()).toHaveAttribute("data-highlighted");
		});
	});

	describe("autoHighlight", () => {
		it("highlights the first match once typing starts, and the arrows wrap past the input", async () => {
			await render(SelectFilterable, {
				rootProps: { defaultOpen: true },
				providerProps: { autoHighlight: true },
			});
			await expect.element(input()).toHaveFocus();
			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("an");
			await expectHighlight("France");

			await userEvent.keyboard("{ArrowUp}");
			await expectHighlight("Japan");
		});

		it("highlights the first visible option even with no query when 'always'", async () => {
			await render(SelectFilterable, {
				rootProps: { defaultOpen: true },
				providerProps: { autoHighlight: "always" },
			});
			await expectHighlight("Australia");
			await expect.element(input()).toHaveFocus();

			await userEvent.keyboard("ger");
			await expectHighlight("Germany");

			await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
			await expectHighlight("Australia");
		});
	});

	describe("onItemHighlighted", () => {
		/** Each call's value. */
		const values = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.map(([value]) => value);

		it("reports the highlighted value and index with the reason for each change", async () => {
			const onItemHighlighted = vi.fn();
			await render(SelectFilterable, { rootProps: { onItemHighlighted } });
			await focusTrigger();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(input()).toHaveAttribute("aria-activedescendant");
			await userEvent.keyboard("{ArrowDown}");
			// Dispatched with a movement, which makes the pointer lead: WebKit's hover from Playwright
			// reports none.
			moveOnto(option("Japan"));
			dispatch(option("Japan"), "pointermove", {
				pointerType: "mouse",
				movementX: 1,
				movementY: 1,
			});
			await expect.element(option("Japan")).toHaveAttribute("data-highlighted");
			dispatch(option("Japan"), "pointerleave", { pointerType: "mouse" });
			await expect.element(option("Japan")).not.toHaveAttribute("data-highlighted");
			// Typing leaves only Japan, at index 0.
			await userEvent.keyboard("jap{ArrowDown}");
			await userEvent.keyboard("{Escape}");
			await expect.element(dialog()).not.toBeInTheDocument();

			expect(
				onItemHighlighted.mock.calls.map(([value, details]) => [
					value,
					details.reason,
					details.index,
				]),
			).toEqual([
				["au", REASONS.none, 0],
				["fr", REASONS.keyboard, 1],
				["jp", REASONS.pointer, 3],
				[undefined, REASONS.pointer, -1],
				["jp", REASONS.keyboard, 0],
				[undefined, REASONS.none, -1],
			]);
		});

		it("reports only the selected option on a keyboard reopening after typing", async () => {
			const onItemHighlighted = vi.fn();
			await render(SelectFilterable, { rootProps: { defaultValue: "jp", onItemHighlighted } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("a");
			await userEvent.keyboard("{Escape}");
			await expect.element(dialog()).not.toBeInTheDocument();
			await focusTrigger();
			onItemHighlighted.mockClear();

			await userEvent.keyboard("{ArrowDown}");

			await expectHighlight("Japan");
			expect(values(onItemHighlighted)).toEqual(["jp"]);
		});

		it("reports the first match once the filtered options settle", async () => {
			const onItemHighlighted = vi.fn();
			await render(SelectFilterable, {
				rootProps: { defaultOpen: true, onItemHighlighted },
				providerProps: { autoHighlight: true },
			});
			await expect.element(input()).toHaveFocus();

			// Germany moves into index 0 as the options before it unmount.
			await userEvent.keyboard("g");

			await expectHighlight("Germany");
			expect(values(onItemHighlighted)).toEqual(["de"]);
		});

		it("reports the option filtering moves into the highlighted index", async () => {
			const onItemHighlighted = vi.fn();
			await render(SelectFilterable, {
				rootProps: { defaultOpen: true, onItemHighlighted },
				providerProps: { autoHighlight: true },
			});
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("a");
			await expectHighlight("Australia");
			expect(values(onItemHighlighted)).toEqual(["au"]);

			// "an" filters Australia out, so France takes index 0.
			await userEvent.keyboard("n");

			await expectHighlight("France");
			expect(values(onItemHighlighted)).toEqual(["au", "fr"]);
			expect(onItemHighlighted.mock.calls[1]![1].index).toBe(0);
		});
	});

	describe("refusals", () => {
		it("doesn't choose the highlighted option with Enter while read-only", async () => {
			const onValueChange = vi.fn();
			await render(SelectFilterable, { rootProps: { readOnly: true, onValueChange } });
			await focusTrigger();
			await userEvent.keyboard("{Enter}");
			await expect.element(input()).toHaveFocus();
			await expectHighlight("Australia");

			await userEvent.keyboard("{Enter}");

			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(dialog()).toBeInTheDocument();
			await expect.element(page.getByRole("listbox")).toHaveAttribute("aria-readonly", "true");
		});

		it("doesn't choose a disabled option or close on a click", async () => {
			const onValueChange = vi.fn();
			await render(SelectFilterable, {
				rootProps: { defaultOpen: true, onValueChange },
				items: [
					{ value: "a", label: "Apple", props: { disabled: true } },
					{ value: "b", label: "Banana" },
				],
			});

			await userEvent.click(option("Apple"), { force: true });

			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(dialog()).toBeVisible();
		});

		it("doesn't choose a highlighted disabled option or close on Enter", async () => {
			const onValueChange = vi.fn();
			await render(SelectFilterable, {
				rootProps: { defaultOpen: true, onValueChange },
				items: [
					{ value: "a", label: "Apple", props: { disabled: true } },
					{ value: "b", label: "Banana" },
				],
			});
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");
			await expectHighlight("Apple");

			await userEvent.keyboard("{Enter}");

			expect(onValueChange).not.toHaveBeenCalled();
			await expect.element(dialog()).toBeVisible();
		});
	});

	describe("typing on the closed trigger", () => {
		it("selects the matching item without opening, as a plain select does", async () => {
			const onValueChange = vi.fn();
			await render(SelectFilterable, { rootProps: { onValueChange } });
			await focusTrigger();

			await userEvent.keyboard("j");

			expect(onValueChange).toHaveBeenCalledExactlyOnceWith("jp", expect.anything());
			await expect.element(page.getByTestId("value")).toHaveTextContent("Japan");
			expect(dialog().query()).toBe(null);
		});

		it("selects an item that the query kept after closing doesn't match", async () => {
			await render(SelectFilterable, { query: "jap", queryFixed: true });
			await focusTrigger();

			await userEvent.keyboard("f");

			await expect.element(page.getByTestId("value")).toHaveTextContent("France");
		});

		it("leaves the query empty for the next opening", async () => {
			await render(SelectFilterable);
			await focusTrigger();
			await userEvent.keyboard("j");

			await userEvent.click(trigger());

			await expect.element(input()).toHaveValue("");
			await expect.poll(optionTexts).toHaveLength(4);
		});

		it("selects nothing from text typed in the input while the popup animates out", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(
				"@keyframes select-filter-exit { to { opacity: 0 } }" +
					' [role="dialog"][data-ending-style] { animation: select-filter-exit 10s linear }',
			);
			const onValueChange = vi.fn();
			await render(SelectFilterable, { rootProps: { onValueChange } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("{Escape}");
			await expect.element(dialog()).toHaveAttribute("data-ending-style");
			// The closing popup is inert and focus is back on the trigger: a script types instead.
			const closing = document.querySelector<HTMLInputElement>('[role="searchbox"]')!;
			expect(closing.closest("[inert]")).not.toBe(null);

			closing.value = "j";
			dispatch(closing, "input");

			expect(onValueChange).not.toHaveBeenCalled();
			expect(closing).toHaveValue("");
		});
	});
});
