// A filterable select's roles and names, what the query keeps (by text or label, groups, a custom
// filter, the empty state), the value it keeps while its options are filtered out, its forms and
// Field, and the List's scroll arrows and class as filtering changes its content.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { SelectListState } from "#lib/components/select/select-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { hiddenInput } from "../../kit/kit-form.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectFilterable from "./fixtures/select-filterable.svelte";

const trigger = () => page.getByTestId("trigger");
const input = (name = "Filter countries") => page.getByRole("searchbox", { name });
const option = (name: string) => page.getByRole("option", { name, exact: true });
const optionTexts = () =>
	page
		.getByRole("option")
		.elements()
		.map((each) => each.textContent);

/** Opens the select with its popup mounted, and waits for the input's focus. */
async function renderOpen(props: Record<string, unknown> = {}) {
	const rootProps = (props.rootProps ?? {}) as Record<string, unknown>;
	const screen = await render(SelectFilterable, {
		...props,
		rootProps: { defaultOpen: true, ...rootProps },
	});
	await expect.element(input()).toHaveFocus();
	return screen;
}

/** Sets the input's text and sends `input`, as a script or assistive technology changes it. */
function setText(target: Element, text: string) {
	(target as HTMLInputElement).value = text;
	dispatch(target, new InputEvent("input", { bubbles: true }));
}

describe("Select.FilterProvider", () => {
	describe("semantics", () => {
		it("renders a combobox trigger that opens a dialog holding a searchbox and a listbox", async () => {
			await renderOpen();
			const popup = page.getByTestId("popup").element();
			const list = page.getByRole("listbox", { name: "Country" }).element();

			const button = trigger().element();
			expect(button.tagName).toBe("BUTTON");
			expect(button).toHaveAttribute("role", "combobox");
			expect(button).toHaveAttribute("aria-haspopup", "dialog");
			expect(button).toHaveAttribute("aria-expanded", "true");
			expect(button).toHaveAttribute("aria-controls", popup.id);
			expect(popup).toHaveAttribute("role", "dialog");
			expect(popup).toHaveAttribute("aria-labelledby", page.getByText("Country").element().id);
			expect(popup).not.toHaveAttribute("aria-activedescendant");
			expect(input().element()).toHaveAttribute("aria-controls", list.id);
			expect(page.getByRole("combobox").elements()).toEqual([button]);
			const options = page.getByRole("option").elements();
			expect(options).toHaveLength(4);
			for (const each of options) {
				expect(each).toHaveAttribute("tabindex", "-1");
				expect(each.id).not.toBe("");
			}
		});

		it("names the trigger with its label only, not its value", async () => {
			await render(SelectFilterable, { rootProps: { defaultValue: "jp" } });

			const named = page.getByRole("combobox", { name: "Country", exact: true });
			await expect.element(named).toBeInTheDocument();
			expect(named.element()).toBe(trigger().element());
		});

		it("keeps the trigger's own label", async () => {
			await render(SelectFilterable, {
				label: null,
				rootProps: { defaultValue: "jp" },
				triggerProps: { "aria-label": "Destination" },
			});

			await expect.element(trigger()).toHaveAccessibleName("Destination");
		});

		it("marks the trigger as required, not the listbox", async () => {
			await renderOpen({ rootProps: { required: true } });

			await expect.element(trigger()).toHaveAttribute("aria-required", "true");
			await expect.element(page.getByRole("listbox")).not.toHaveAttribute("aria-required");
		});

		it("marks the list as multiselectable in multiple mode, not the popup", async () => {
			await renderOpen({ rootProps: { multiple: true } });

			await expect
				.element(page.getByRole("listbox"))
				.toHaveAttribute("aria-multiselectable", "true");
			await expect.element(page.getByTestId("popup")).not.toHaveAttribute("aria-multiselectable");
		});

		it("ignores alignItemWithTrigger and places the popup below the trigger", async () => {
			await renderOpen({
				rootProps: { defaultValue: "fr" },
				positionerProps: { alignItemWithTrigger: true },
			});

			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-side", "bottom");
		});

		it("leaves a select without a FilterProvider as it was", async () => {
			await render(SelectDemo, { rootProps: { defaultOpen: true }, listProps: {} });

			await expect.element(trigger()).toHaveAttribute("role", "combobox");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			expect(page.getByRole("dialog").query()).toBe(null);
		});

		it("leaves a plain select inside the popup unfiltered", async () => {
			// The nested select opens too and takes focus: only the filtering is checked.
			await render(SelectFilterable, { nestedSelect: true, rootProps: { defaultOpen: true } });
			await expect.element(option("France")).toBeInTheDocument();

			setText(input().element(), "zz");

			await expect.element(option("France")).not.toBeInTheDocument();
			await expect.element(option("Name")).toBeInTheDocument();
			await expect.element(page.getByTestId("nested-popup")).not.toHaveAttribute("role", "dialog");
			await expect.element(page.getByTestId("nested-trigger")).toHaveAttribute("role", "combobox");
		});
	});

	describe("filtering", () => {
		it("keeps the options the query matches and shows Empty when none does", async () => {
			await renderOpen();

			await userEvent.keyboard("an");
			await expect.poll(optionTexts).toEqual(["France", "Germany", "Japan"]);
			expect(page.getByText("No matches").query()).toBe(null);

			await userEvent.keyboard("x");
			await expect.poll(optionTexts).toEqual([]);
			await expect.element(page.getByText("No matches")).toBeInTheDocument();

			await userEvent.click(page.getByLabelText("Clear filter"));
			await expect.element(input()).toHaveValue("");
			await expect.poll(optionTexts).toHaveLength(4);
			await expect.element(input()).toHaveFocus();
		});

		it("matches an item's label rather than its text", async () => {
			await renderOpen({
				items: [
					{ value: "de", label: "Germany", props: { label: "Deutschland" } },
					{ value: "fr", label: "France" },
				],
			});

			await userEvent.keyboard("deut");

			await expect.poll(optionTexts).toEqual(["Germany"]);
		});

		it("hides a group whose options are all filtered out", async () => {
			await renderOpen({
				groups: [
					{ label: "Europe", items: [{ value: "fr", label: "France" }] },
					{ label: "Asia", items: [{ value: "jp", label: "Japan" }] },
				],
			});

			await userEvent.keyboard("jap");

			await expect.element(page.getByTestId("europe")).toHaveAttribute("hidden");
			await expect.element(page.getByTestId("asia")).not.toHaveAttribute("hidden");
		});

		// Backspace edits the input, so WebKit keeps the page (a real unhandled one leaves it).
		it("matches with a custom filter", async () => {
			await renderOpen({
				providerProps: {
					filter: (text: string, query: string) => text.toLowerCase().startsWith(query),
				},
			});

			await userEvent.keyboard("an");
			await expect.poll(optionTexts).toEqual([]);
			await userEvent.keyboard("{Backspace}{Backspace}ja");

			await expect.poll(optionTexts).toEqual(["Japan"]);
		});

		it("filters a disabled option like any other", async () => {
			await renderOpen({
				items: [
					{ value: "a", label: "Apple", props: { disabled: true } },
					{ value: "b", label: "Banana" },
				],
			});

			await userEvent.keyboard("app");

			await expect.poll(optionTexts).toEqual(["Apple"]);
		});
	});

	describe("the selected value while filtered out", () => {
		it("keeps the selected label while the selected option is filtered out", async () => {
			const onValueChange = vi.fn();
			await renderOpen({ rootProps: { defaultValue: "fr", onValueChange } });

			await userEvent.keyboard("jap");
			await expect.element(option("France")).not.toBeInTheDocument();
			await expect.element(page.getByTestId("value")).toHaveTextContent("France");
			expect(onValueChange).not.toHaveBeenCalled();

			await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
			await expect.element(option("France")).toHaveAttribute("aria-selected", "true");
			await expect.element(page.getByTestId("value")).toHaveTextContent("France");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("keeps every selected value while selected options are filtered out", async () => {
			const onValueChange = vi.fn();
			await renderOpen({
				rootProps: { multiple: true, defaultValue: ["au", "fr"], onValueChange },
			});

			await userEvent.keyboard("jap");
			await expect.poll(optionTexts).toHaveLength(1);
			expect(onValueChange).not.toHaveBeenCalled();

			await userEvent.click(option("Japan"));

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]![0]).toEqual(["au", "fr", "jp"]);
			await expect.element(page.getByRole("dialog")).toBeInTheDocument();
			await expect.element(input()).toHaveFocus();
		});
	});

	describe("forms", () => {
		it("submits the selected item through itemToStringValue while it's filtered out", async () => {
			const items = [
				{ country: "Canada", code: "CA" },
				{ country: "Australia", code: "AU" },
			];
			const screen = await renderOpen({
				rootProps: {
					name: "country",
					defaultValue: items[0],
					itemToStringLabel: (item: unknown) => (item as { country: string }).country,
					itemToStringValue: (item: unknown) => (item as { code: string }).code,
				},
				items: items.map((item) => ({ value: item, label: item.country })),
			});
			const hidden = () => hiddenInput(screen.container, "text");
			expect(hidden().value).toBe("CA");

			await userEvent.keyboard("aus");
			await expect.element(option("Canada")).not.toBeInTheDocument();
			expect(hidden().value).toBe("CA");
			await expect.element(page.getByTestId("value")).toHaveTextContent("Canada");

			await userEvent.click(option("Australia"));
			await expect.poll(() => hidden().value).toBe("AU");
		});

		it("works in a Field, whose label names the dialog and the list", async () => {
			await renderOpen({ inField: true, label: null });

			await expect.element(page.getByRole("dialog", { name: "Region" })).toBeInTheDocument();
			await expect.element(page.getByRole("listbox", { name: "Region" })).toBeInTheDocument();
		});
	});

	describe("Select.List", () => {
		it("hides the down arrow once the filtered list no longer scrolls", async () => {
			await renderOpen({
				scrollArrows: true,
				listProps: { style: "max-height: 40px; overflow-y: auto" },
				itemProps: { style: "height: 30px" },
			});
			await expect.element(page.getByTestId("down")).toHaveAttribute("data-visible");

			await userEvent.keyboard("jap");

			await expect.element(page.getByTestId("down")).not.toBeInTheDocument();
		});

		it("resolves a class function beside the class that hides its scrollbar", async () => {
			await renderOpen({
				scrollArrows: true,
				listProps: { class: (_state: SelectListState) => "list-class" },
			});
			const list = page.getByRole("listbox");

			await expect.poll(() => list.element().classList.length).toBe(2);
			await expect.element(list).toHaveClass("list-class");
		});
	});
});
