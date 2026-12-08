// Select.FilterProvider's query: its reasons, the clear after an item press in multiple mode and the
// highlight it keeps, the close that clears it once the popup has animated out, a query the app
// keeps or filters by itself, a highlight that the options changing under it drops, and useFilter.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { injectStyle } from "../../kit/kit-style.js";
import SelectFilterable from "./fixtures/select-filterable.svelte";

const COUNTRIES = [
	{ value: "au", label: "Australia" },
	{ value: "fr", label: "France" },
	{ value: "de", label: "Germany" },
	{ value: "jp", label: "Japan" },
];

const trigger = () => page.getByTestId("trigger");
const input = () => page.getByRole("searchbox", { name: "Filter countries" });
const option = (name: string) => page.getByRole("option", { name, exact: true });
const dialog = () => page.getByRole("dialog");
const optionTexts = () =>
	page
		.getByRole("option")
		.elements()
		.map((each) => each.textContent);

/** Each call's query and reason. */
const queries = (spy: ReturnType<typeof vi.fn>) =>
	spy.mock.calls.map(([value, details]) => [value, details.reason]);

/** Renders the select open and waits for the input's focus. */
async function renderOpen(props: Record<string, unknown> = {}) {
	const rootProps = (props.rootProps ?? {}) as Record<string, unknown>;
	const screen = await render(SelectFilterable, {
		...props,
		rootProps: { defaultOpen: true, ...rootProps },
	});
	await expect.element(input()).toHaveFocus();
	return screen;
}

/** Expects the input to point at the option named `name`. */
async function expectHighlight(name: string) {
	await expect.element(input()).toHaveAttribute("aria-activedescendant", option(name).element().id);
}

/** Holds the popup in a 10-second exit animation. */
function slowExit() {
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	injectStyle(
		"@keyframes select-filter-exit { to { opacity: 0 } }" +
			' [role="dialog"][data-ending-style] { animation: select-filter-exit 10s linear }',
	);
}

describe("Select.FilterProvider", () => {
	describe("the query's reasons", () => {
		it("reports typing as input-change and emptying the input as input-clear", async () => {
			const onValueChange = vi.fn();
			await renderOpen({ providerProps: { onValueChange } });

			await userEvent.keyboard("j{Backspace}");

			expect(queries(onValueChange)).toEqual([
				["j", REASONS.inputChange],
				["", REASONS.inputClear],
			]);
		});

		it("ignores an edit that the app cancels", async () => {
			await renderOpen({
				providerProps: {
					onValueChange: (_value: string, details: { cancel(): void }) => details.cancel(),
				},
			});

			await userEvent.keyboard("j");

			await expect.element(input()).toHaveValue("");
			await expect.poll(optionTexts).toHaveLength(4);
		});
	});

	describe("an item press in multiple mode", () => {
		/** Opens a multiple select, types "jap", and presses Japan. */
		async function chooseJapanWhileFiltering(providerProps: Record<string, unknown> = {}) {
			await renderOpen({ rootProps: { multiple: true }, providerProps });
			await userEvent.keyboard("jap");
			await expect.poll(optionTexts).toEqual(["Japan"]);
			await userEvent.click(option("Japan"));
		}

		it("clears the query and reports it as an item press", async () => {
			const onValueChange = vi.fn();
			await chooseJapanWhileFiltering({ onValueChange });

			await expect.element(input()).toHaveValue("");
			await expect.poll(optionTexts).toHaveLength(4);
			const [value, details] = onValueChange.mock.calls.at(-1)!;
			expect(value).toBe("");
			expect(details.reason).toBe(REASONS.inputClear);
			expect(details.isItemPress).toBe(true);
		});

		it("keeps the query when the app cancels the clear", async () => {
			await chooseJapanWhileFiltering({
				onValueChange: (_value: string, details: { isItemPress?: boolean; cancel(): void }) => {
					if (details.isItemPress) {
						details.cancel();
					}
				},
			});

			await expect.element(input()).toHaveValue("jap");
			await expect.poll(optionTexts).toEqual(["Japan"]);
			await expect.element(option("Japan")).toHaveAttribute("aria-selected", "true");
		});

		it("keeps a query of only whitespace", async () => {
			await renderOpen({ rootProps: { multiple: true }, providerProps: { defaultValue: " " } });
			await expect.element(input()).toHaveValue(" ");

			await userEvent.click(option("France"));

			await expect.element(option("France")).toHaveAttribute("aria-selected", "true");
			await expect.element(input()).toHaveValue(" ");
		});

		it("keeps the toggled option highlighted once the query clears", async () => {
			await renderOpen({ rootProps: { multiple: true } });
			await userEvent.keyboard("ger{ArrowDown}");
			await expectHighlight("Germany");

			await userEvent.keyboard("{Enter}");

			await expect.element(input()).toHaveValue("");
			await expect.poll(optionTexts).toHaveLength(4);
			await expectHighlight("Germany");
		});

		it("keeps a deselected option highlighted once the query clears", async () => {
			await renderOpen({ rootProps: { multiple: true, defaultValue: ["de"] } });
			await userEvent.keyboard("ger{ArrowDown}{Enter}");

			await expect.element(input()).toHaveValue("");
			await expect.element(option("Germany")).toHaveAttribute("aria-selected", "false");
			await expectHighlight("Germany");
		});

		it("highlights an option deselected from the middle of the value once the query clears", async () => {
			await renderOpen({ rootProps: { multiple: true, defaultValue: ["au", "fr", "jp"] } });

			await userEvent.keyboard("fra{ArrowDown}{Enter}");

			await expect.element(input()).toHaveValue("");
			await expect.element(option("France")).toHaveAttribute("aria-selected", "false");
			await expectHighlight("France");
		});

		it("keeps a toggled option whose value is null highlighted once the query clears", async () => {
			await renderOpen({
				rootProps: { multiple: true },
				items: [
					{ value: "a", label: "Alpha" },
					{ value: null, label: "Nothing" },
					{ value: "b", label: "Beta" },
				],
			});

			await userEvent.keyboard("Nothing{ArrowDown}{Enter}");

			await expect.element(input()).toHaveValue("");
			await expectHighlight("Nothing");
		});

		it("doesn't bring the toggled option's highlight back when the query clears again", async () => {
			await renderOpen({ rootProps: { multiple: true } });
			await userEvent.keyboard("ger{ArrowDown}{Enter}");
			await expectHighlight("Germany");

			await userEvent.keyboard("x");
			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");
			await userEvent.keyboard("{Backspace}");
			await Promise.resolve();

			await expect.element(input()).toHaveValue("");
			expect(input().element()).not.toHaveAttribute("aria-activedescendant");
		});

		it("doesn't bring a toggled highlight back once a query the app kept through the clear empties", async () => {
			const screen = await renderOpen({
				rootProps: { multiple: true },
				query: "a",
				queryFixed: true,
			});
			await userEvent.keyboard("{ArrowDown}{Enter}");
			await expect.element(option("Australia")).toHaveAttribute("aria-selected", "true");
			await userEvent.keyboard("{ArrowDown}");
			await expectHighlight("France");

			await screen.rerender({
				rootProps: { defaultOpen: true, multiple: true },
				query: "",
				queryFixed: true,
			});
			await Promise.resolve();

			expect(input().element().getAttribute("aria-activedescendant")).not.toBe(
				option("Australia").element().id,
			);
		});
	});

	describe("closing", () => {
		it("clears the query with popup-close and opens empty next time", async () => {
			const onValueChange = vi.fn();
			await render(SelectFilterable, { providerProps: { onValueChange } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("jap");
			onValueChange.mockClear();

			await userEvent.keyboard("{Escape}");

			await expect.element(dialog()).not.toBeInTheDocument();
			expect(queries(onValueChange)).toEqual([["", REASONS.popupClose]]);
			await userEvent.click(trigger());
			await expect.element(input()).toHaveValue("");
			await expect.poll(optionTexts).toHaveLength(4);
		});

		it("keeps a query the app holds through popup-close", async () => {
			await render(SelectFilterable, {
				query: "jap",
				providerProps: {
					onValueChange: (_value: string, details: { reason: string; cancel(): void }) => {
						if (details.reason === REASONS.popupClose) {
							details.cancel();
						}
					},
				},
			});
			await userEvent.click(trigger());
			await expect.element(input()).toBeInTheDocument();
			await expect.poll(optionTexts).toHaveLength(1);
			await userEvent.keyboard("{Escape}");
			await expect.element(dialog()).not.toBeInTheDocument();

			await userEvent.click(trigger());

			await expect.element(input()).toHaveValue("jap");
			await expect.poll(optionTexts).toHaveLength(1);
		});

		it("keeps the options the app filtered by itself while the popup animates out", async () => {
			slowExit();
			const onValueChange = vi.fn();
			// Matches the country code, which the built-in filter wouldn't find in the label.
			await render(SelectFilterable, {
				items: (query: string) => COUNTRIES.filter((country) => country.value.includes(query)),
				providerProps: { filter: null, onValueChange },
			});
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("jp");
			await expect.poll(optionTexts).toEqual(["Japan"]);

			await userEvent.keyboard("{Escape}");

			await expect.element(dialog()).toHaveAttribute("data-ending-style");
			expect(optionTexts()).toEqual(["Japan"]);
			expect(queries(onValueChange)).not.toContainEqual(["", REASONS.popupClose]);
			for (const animation of dialog().element().getAnimations()) {
				animation.finish();
			}
			await expect.element(dialog()).not.toBeInTheDocument();
			expect(queries(onValueChange).at(-1)).toEqual(["", REASONS.popupClose]);
		});

		it("opens at the selected option when reopened during the exit animation", async () => {
			slowExit();
			await render(SelectFilterable, { rootProps: { defaultValue: "de" } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("ja{Escape}");
			await expect.element(dialog()).toHaveAttribute("data-ending-style");

			await userEvent.click(trigger());

			await expect.element(dialog()).toHaveAttribute("data-open");
			await expect.element(input()).toHaveValue("");
			await expect.element(option("Germany")).toHaveAttribute("data-highlighted");
		});

		it("doesn't highlight the selected option while closing after the query was cleared", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			injectStyle(
				'[role="dialog"] { transition: opacity 200ms } [role="dialog"][data-ending-style] { opacity: 0 }',
			);
			await render(SelectFilterable, { rootProps: { defaultValue: "de" } });
			await userEvent.click(trigger());
			await expect.element(input()).toHaveFocus();
			await userEvent.keyboard("a{Backspace}");
			await expect.element(input()).toHaveValue("");
			await expect.element(option("Germany")).not.toHaveAttribute("data-highlighted");
			const highlightedWhileClosing: string[] = [];
			const observer = new MutationObserver(() => {
				const highlighted = document.querySelector('[role="option"][data-highlighted]');
				if (highlighted) {
					highlightedWhileClosing.push(highlighted.textContent ?? "");
				}
			});
			observer.observe(document.body, { subtree: true, attributes: true, childList: true });

			try {
				await userEvent.keyboard("{Escape}");
				await expect.element(dialog()).not.toBeInTheDocument();
			} finally {
				observer.disconnect();
			}

			expect(highlightedWhileClosing).toEqual([]);
		});
	});

	describe("options changing under the highlight", () => {
		const LETTERS = (labels: string[]) => labels.map((label) => ({ value: label, label }));

		/** Sets the input's text and sends `input`, as a script changes it. */
		function setText(text: string) {
			const element = input().element() as HTMLInputElement;
			element.value = text;
			dispatch(element, new InputEvent("input", { bubbles: true }));
		}

		it("drops a highlight whose options the app replaced, with filter null", async () => {
			const screen = await renderOpen({
				providerProps: { filter: null },
				items: LETTERS(["A", "B", "C"]),
			});
			// With no matching of its own, the query still has to change for the options to be checked.
			setText("q");
			await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
			await expectHighlight("C");

			await screen.rerender({
				rootProps: { defaultOpen: true },
				providerProps: { filter: null },
				items: LETTERS(["X", "Y", "Z"]),
			});

			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");
		});

		it("keeps autoHighlight on the first option as the app's results change, with filter null", async () => {
			const props = { providerProps: { autoHighlight: true, filter: null } };
			const screen = await renderOpen({ ...props, items: LETTERS(["A", "B"]) });
			setText("q");
			await expectHighlight("A");

			await screen.rerender({ ...props, rootProps: { defaultOpen: true }, items: [] });
			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");
			await screen.rerender({
				...props,
				rootProps: { defaultOpen: true },
				items: LETTERS(["X", "Y"]),
			});

			await expectHighlight("X");
		});

		it("drops a highlight whose options are reordered while the query is empty", async () => {
			const screen = await renderOpen({ items: LETTERS(["A", "B"]) });
			await userEvent.keyboard("{ArrowDown}{ArrowDown}");
			await expectHighlight("B");

			await screen.rerender({ rootProps: { defaultOpen: true }, items: LETTERS(["B", "A"]) });

			await expect.element(input()).not.toHaveAttribute("aria-activedescendant");
		});
	});

	describe("Select.useFilter", () => {
		it("matches anywhere, at the start or at the end, ignoring case and accents", () => {
			const filter = Select.useFilter({ locale: "en-US" });

			expect(filter.contains("Résumé", "SUM")).toBe(true);
			expect(filter.startsWith("Résumé", "resu")).toBe(true);
			expect(filter.endsWith("Résumé", "me")).toBe(true);
			expect(filter.startsWith("Résumé", "me")).toBe(false);
		});

		it("reads an item through itemToString", () => {
			const filter = Select.useFilter();
			const item = { code: "jp", name: "Japan" };

			expect(filter.contains(item, "apa", (each) => each.name)).toBe(true);
			expect(filter.contains(item, "jp", (each) => each.name)).toBe(false);
		});
	});
});
