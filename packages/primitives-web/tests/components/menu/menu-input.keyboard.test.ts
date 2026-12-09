// Menu.Input keyboard: walks the list with the arrow keys and releases the highlight at the end;
// starts navigation from the top again after closing and reopening; keeps the highlight index in
// step with the highlighted item after the input is refocused; resets the highlight when the query…

import type {} from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { MenuFilterProviderChangeEventDetails } from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuFilterRootBNested from "./fixtures/menu-filter-root-b-nested.svelte";
import MenuFilterRootBSimple from "./fixtures/menu-filter-root-b-simple.svelte";
import MenuFilterRootCCheckbox from "./fixtures/menu-filter-root-c-checkbox.svelte";
import MenuFilterRootCHiddenLabels from "./fixtures/menu-filter-root-c-hidden-labels.svelte";
import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";
import MenuFilterRootCRestoreFocus from "./fixtures/menu-filter-root-c-restore-focus.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();

	return {
		userAgent: {
			...actual.userAgent,
			engine: { ...actual.userAgent.engine, webkit: false },
			screenReader: { ...actual.userAgent.screenReader, voiceOver: false },
		},
	};
});

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

/** A filterable "Move to folder" submenu with its input and a "Documents" item. */
const folders = {
	label: "Move to folder",
	inputLabel: "Filter folders",
	items: ["Documents"],
};

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("keyboard navigation", () => {
		async function openWithKeyboard() {
			const trigger = page.getByRole("button", { name: "Actions" }).element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			// The popup hands focus to the input asynchronously, so keys pressed before it lands
			// reach the body instead.
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			return input;
		}

		it("walks the list with the arrow keys and releases the highlight at the end", async () => {
			await render(MenuFilterRootCMenu);
			const input = await openWithKeyboard();

			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);

			await userEvent.keyboard("[ArrowDown][ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Delete" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			// Past the last item the highlight is released back to the input, matching Combobox.
			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});
		});

		it("starts navigation from the top again after closing and reopening", async () => {
			await render(MenuFilterRootCMenu);
			await openWithKeyboard();

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Duplicate" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			await userEvent.keyboard("[Escape]");
			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});

			const reopenedInput = await openWithKeyboard();
			expect(reopenedInput).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});
			expect(page.getByRole("menuitem", { name: "Duplicate" }).element()).not.toHaveAttribute(
				"data-highlighted",
			);
		});

		it("keeps the highlight index in step with the highlighted item after the input is refocused", async () => {
			await render(MenuFilterRootCMenu);
			const input = await openWithKeyboard();

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Duplicate" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			// Refocusing the input keeps the highlight, and list navigation must keep its cursor on
			// the same item. If the two drift apart, the next arrow key moves from the wrong position.
			input.blur();
			input.focus();
			await settle();

			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Duplicate" }).element().id,
			);

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Delete" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});
		});

		it("resets the highlight when the query changes and rebuilds it from the first match", async () => {
			await render(MenuFilterRootCMenu);
			const input = await openWithKeyboard();

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Duplicate" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			await userEvent.type(input, "e");
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});
		});
	});

	describe("typeahead", () => {
		it("does not move the highlight while typing into the input", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				items: ["Rename", "Duplicate"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("d");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
			});
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});
	});

	describe("canceling changes", () => {
		it("stays closed when onOpenChange is canceled", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { onOpenChange: (_, eventDetails) => eventDetails.cancel() },
				items: ["Rename"],
			});

			await userEvent.click(page.getByRole("button", { name: "Actions" }).element());

			expect(page.getByRole("menu").query()).toBe(null);
		});

		it("leaves a checkbox item unchecked when onCheckedChange is canceled", async () => {
			await render(MenuFilterRootCCheckbox);

			const item = page.getByRole("menuitemcheckbox", { name: "Show hidden" }).element();
			await userEvent.click(item);

			expect(item).toHaveAttribute("aria-checked", "false");
		});

		it("tracks a controlled checkbox item", async () => {
			await render(MenuFilterRootCCheckbox, { controlled: true });

			const item = page.getByRole("menuitemcheckbox", { name: "Show hidden" }).element();
			expect(item).toHaveAttribute("aria-checked", "false");

			await userEvent.click(item);

			await vi.waitFor(() => {
				expect(item).toHaveAttribute("aria-checked", "true");
			});
		});
	});

	describe("IME composition", () => {
		it("filters on the committed text, not the composition in progress", async () => {
			const onValueChange = vi.fn();
			await render(MenuFilterRootCMenu, {
				providerProps: { onValueChange },
				rootProps: { open: true },
				trigger: false,
				empty: "No actions found.",
				items: ["日本語", "Rename"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			dispatch(input, "compositionstart");
			(input as HTMLInputElement).value = "にほ";
			dispatch(input, "input");

			expect(input).toHaveValue("にほ");
			expect(onValueChange).not.toHaveBeenCalled();
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
			expect(page.getByText("No actions found.", { exact: true }).query()).toBe(null);

			(input as HTMLInputElement).value = "日本";
			dispatch(input, "input");
			dispatch(input, "compositionend");

			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]![0]).toBe("日本");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
			});
			expect(page.getByRole("menuitem", { name: "日本語" }).element()).toBeVisible();
		});
	});

	describe("input value change reasons", () => {
		function renderReasonMenu(onValueChange: (value: string, reason: string) => void) {
			return render(MenuFilterRootCMenu, {
				providerProps: {
					onValueChange: (value: string, eventDetails: MenuFilterProviderChangeEventDetails) =>
						onValueChange(value, eventDetails.reason),
				},
				rootProps: { defaultOpen: true },
				clear: true,
				items: ["Rename"],
			});
		}

		it("reports input-change while typing", async () => {
			const onValueChange = vi.fn();
			await renderReasonMenu(onValueChange);

			await userEvent.type(page.getByRole("searchbox", { name: "Filter actions" }).element(), "r");

			expect(onValueChange).toHaveBeenCalledWith("r", "input-change");
		});

		it("reports input-clear when the field is emptied", async () => {
			const onValueChange = vi.fn();
			await renderReasonMenu(onValueChange);

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await userEvent.type(input, "r");
			await userEvent.clear(input);

			expect(onValueChange).toHaveBeenLastCalledWith("", "input-clear");
		});

		it("reports clear-press when the clear button is used", async () => {
			const onValueChange = vi.fn();
			await renderReasonMenu(onValueChange);

			await userEvent.type(page.getByRole("searchbox", { name: "Filter actions" }).element(), "r");
			await userEvent.click(page.getByLabelText("Clear filter", { exact: true }).element());

			expect(onValueChange).toHaveBeenLastCalledWith("", "clear-press");
		});

		it("reports popup-close when a controlled close discards the query", async () => {
			const onValueChange = vi.fn();
			const providerProps = {
				defaultValue: "ren",
				onValueChange: (value: string, eventDetails: MenuFilterProviderChangeEventDetails) =>
					onValueChange(value, eventDetails.reason),
			};

			const view = await render(MenuFilterRootCMenu, {
				providerProps,
				rootProps: { open: true },
				items: ["Rename"],
			});
			await view.rerender({ rootProps: { open: false } });

			expect(onValueChange).toHaveBeenCalledWith("", "popup-close");
		});
	});

	describe("filtering", () => {
		it("does not activate the highlighted item when Enter commits an IME composition", async () => {
			const onClick = vi.fn();
			await render(MenuFilterRootBSimple, {
				rootProps: { defaultOpen: true },
				triggerLabel: "Actions",
				inputLabel: "Filter actions",
				items: ["Rename"],
				itemProps: { Rename: { onclick: onClick } },
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Rename" }).element().id,
			);

			dispatch(input, "keydown", { key: "Enter", keyCode: 229, which: 229 });

			expect(onClick).not.toHaveBeenCalled();
		});

		it("uses RTL cross-axis keys to enter and leave a filterable submenu", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [folders],
				direction: "rtl",
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown][ArrowLeft]");

			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			dispatch(submenuInput, "mousemove");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowRight]");

			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter folders" }).query()).toBe(null);
			});
			expect(parentInput).toHaveFocus();
			expect(parentInput).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Move to folder" }).element().id,
			);
		});

		describe("cross-axis arrow keys with a query", () => {
			const archive = { ...folders, items: ["Archive"] };

			it("opens the highlighted submenu with ArrowRight only from the end of the text", async () => {
				await render(MenuFilterRootBNested, { submenus: [archive] });
				const input = page.getByRole("searchbox", { name: "Filter actions" });
				await userEvent.click(input);
				await userEvent.keyboard("mo[ArrowDown]");
				const trigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
				expect(input.element()).toHaveAttribute("aria-activedescendant", trigger.id);
				(input.element() as HTMLInputElement).setSelectionRange(1, 1);

				await userEvent.keyboard("[ArrowRight]");
				expect((input.element() as HTMLInputElement).selectionStart).toBe(2);
				expect(trigger).toHaveAttribute("aria-expanded", "false");

				await userEvent.keyboard("[ArrowRight]");
				await expect.element(page.getByRole("searchbox", { name: "Filter folders" })).toHaveFocus();
			});

			it("closes the submenu with ArrowLeft only from the start of the text", async () => {
				await render(MenuFilterRootBNested, { submenus: [archive] });
				const parentInput = page.getByRole("searchbox", {
					name: "Filter actions",
				});
				await userEvent.click(parentInput);
				await userEvent.keyboard("[ArrowDown][ArrowRight]");
				const submenuInput = page.getByRole("searchbox", {
					name: "Filter folders",
				});
				await expect.element(submenuInput).toHaveFocus();
				await userEvent.keyboard("ar");

				await userEvent.keyboard("[ArrowLeft][ArrowLeft]");
				expect((submenuInput.element() as HTMLInputElement).selectionStart).toBe(0);
				expect(submenuInput.element()).toHaveFocus();

				await userEvent.keyboard("[ArrowLeft]");
				await expect.element(submenuInput).not.toBeInTheDocument();
				expect(parentInput.element()).toHaveFocus();
			});
		});

		it("does not forward submenu navigation keys while composing text", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [{ ...folders, triggerProps: { openOnHover: false } }],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");

			dispatch(input, "keydown", {
				key: "ArrowRight",
				keyCode: 229,
				which: 229,
			});

			expect(page.getByRole("searchbox", { name: "Filter folders" }).query()).toBe(null);
		});
	});
});

describe("filterable menu navigation regressions", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe.each([false, true])("with a filtered submenu: %s", (filterSubmenu) => {
		it.each([
			["[ArrowRight]", "[ArrowLeft]"],
			["[ArrowRight]", "{Shift>}[Tab]{/Shift}"],
			["[Enter]", "[Escape]"],
		])(
			"restores input focus after opening with %s and closing with %s",
			async (openKey, closeKey) => {
				await render(MenuFilterRootCRestoreFocus, { filterSubmenu });
				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await vi.waitFor(() => expect(input).toHaveFocus());
				await userEvent.keyboard(`[ArrowDown]${openKey}`);
				const child = filterSubmenu
					? await vi.waitFor(() =>
							page.getByRole("searchbox", { name: "Filter child actions" }).element(),
						)
					: await vi.waitFor(() => page.getByRole("menuitem", { name: "Child action" }).element());
				await vi.waitFor(() => expect(child).toHaveFocus());
				await userEvent.keyboard(closeKey);
				await vi.waitFor(() =>
					expect(page.getByRole("menuitem", { name: "Child action" }).query()).toBe(null),
				);
				await vi.waitFor(() => expect(input).toHaveFocus());
				await userEvent.keyboard("ren");
				expect(input).toHaveValue("ren");
				expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
			},
		);
	});

	it("does not repeat matching when navigating past hidden component labels", async () => {
		const filter = vi.fn((text: string, query: string) => text.includes(query));
		await render(MenuFilterRootCHiddenLabels, { filter });
		const input = page.getByRole("searchbox").element();
		await vi.waitFor(() => expect(page.getByRole("menuitem").elements()).toHaveLength(2));
		await vi.waitFor(() => expect(input).toHaveFocus());
		filter.mockClear();
		await userEvent.keyboard("[ArrowDown]");
		expect(page.getByRole("menuitem", { name: "Match 1" }).element()).toHaveAttribute(
			"data-highlighted",
		);
		expect(filter).not.toHaveBeenCalled();
	});
});
