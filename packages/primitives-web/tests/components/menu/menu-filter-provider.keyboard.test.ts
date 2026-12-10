// Menu.FilterProvider keyboard: automatically highlights the first match after the user types;
// updates the active descendant when filtering replaces a custom-id item; always highlights the
// first item when autoHighlight is; keeps a highlight when typing does not change the trimmed query…

import type {} from "@sohedra/primitives-core/foundation/kernel";
// FilterDropdown.Root: renders the expected markup and ARIA relationships; keeps focus on the
// input when the list or popup background is clicked; focuses the input when the pointer enters
// or the popup itself receives focus; does not focus a parent input when the pointer enters an…
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuFilterRootAAlwaysSubmenu from "./fixtures/menu-filter-root-a-always-submenu.svelte";
import MenuFilterRootAControlled from "./fixtures/menu-filter-root-a-controlled.svelte";
import MenuFilterRootADialog from "./fixtures/menu-filter-root-a-dialog.svelte";
import MenuFilterRootAMenu from "./fixtures/menu-filter-root-a-menu.svelte";
import MenuFilterRootAPreview from "./fixtures/menu-filter-root-a-preview.svelte";
import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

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

/** Turns animations on for this test only. */
const items = (...texts: string[]) => texts.map((text) => ({ text }));

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("filtering", () => {
		describe("prop: autoHighlight", () => {
			it("automatically highlights the first match after the user types", async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: true },
					rootProps: { defaultOpen: true },
					items: items("Rename", "Duplicate", "Delete"),
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				expect(input).not.toHaveAttribute("aria-activedescendant");

				await userEvent.type(input, "d");

				const duplicate = page.getByRole("menuitem", { name: "Duplicate" }).element();
				await vi.waitFor(() => {
					expect(duplicate).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", duplicate.id);

				await userEvent.type(input, "el");

				const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
				await vi.waitFor(() => {
					expect(deleteItem).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", deleteItem.id);
			});

			it("updates the active descendant when filtering replaces a custom-id item", async () => {
				const providerProps = (value: string) => ({
					autoHighlight: "always" as const,
					value,
					onValueChange: () => {},
				});
				const view = await render(MenuFilterRootAMenu, {
					providerProps: providerProps(""),
					rootProps: { open: true },
					trigger: false,
					inputLabel: "Filter fruit",
					items: [
						{ text: "Apple", renderId: "apple-item" },
						{ text: "Banana", renderId: "banana-item" },
					],
				});

				const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", "apple-item");
				});

				await view.rerender({ providerProps: providerProps("ban") });

				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", "banana-item");
				});
				expect(page.getByRole("menuitem", { name: "Apple" }).query()).toBe(null);
			});

			it('always highlights the first item when autoHighlight is "always"', async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: "always" },
					rootProps: { open: true },
					trigger: false,
					items: items("Rename", "Delete"),
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				const rename = page.getByRole("menuitem", { name: "Rename" }).element();

				await vi.waitFor(() => {
					expect(rename).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", rename.id);
			});

			it.each([true, "always"] as const)(
				"keeps a highlight when typing does not change the trimmed query with autoHighlight=%s",
				async (autoHighlight) => {
					await render(MenuFilterRootAMenu, {
						providerProps: { autoHighlight },
						rootProps: { open: true },
						trigger: false,
						items: items("Google Calendar", "Google Chrome"),
					});

					const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
					await userEvent.type(input, "Google");

					const firstItem = page.getByRole("menuitem", { name: "Google Calendar" }).element();
					await vi.waitFor(() => {
						expect(firstItem).toHaveAttribute("data-highlighted");
					});

					await userEvent.type(input, " ");

					await vi.waitFor(() => {
						expect(firstItem).toHaveAttribute("data-highlighted");
					});
					expect(input).toHaveAttribute("aria-activedescendant", firstItem.id);
				},
			);

			it.each([true, "always"] as const)(
				"does not allow arrow navigation to escape when autoHighlight is %s",
				async (autoHighlight) => {
					await render(MenuFilterRootAMenu, {
						providerProps: { autoHighlight },
						rootProps: { open: true },
						trigger: false,
						items: items("Rename", "Delete"),
					});

					const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
					if (autoHighlight === true) {
						await userEvent.type(input, "e");
					} else {
						input.focus();
						await settle();
					}

					const firstItem = page.getByRole("menuitem", { name: "Rename" }).element();
					await vi.waitFor(() => {
						expect(firstItem).toHaveAttribute("data-highlighted");
					});

					await userEvent.keyboard("[ArrowUp]");

					const lastItem = page.getByRole("menuitem", { name: "Delete" }).element();
					await vi.waitFor(() => {
						expect(lastItem).toHaveAttribute("data-highlighted");
					});
					expect(input).toHaveAttribute("aria-activedescendant", lastItem.id);

					await userEvent.keyboard("[ArrowDown]");

					await vi.waitFor(() => {
						expect(firstItem).toHaveAttribute("data-highlighted");
					});
					expect(input).toHaveAttribute("aria-activedescendant", firstItem.id);
				},
			);

			it("always highlights the first item when mounted inside an opened dialog", async () => {
				await render(MenuFilterRootADialog);

				await userEvent.click(page.getByRole("button", { name: "Open palette" }).element());

				const input = await vi.waitFor(() =>
					page.getByRole("searchbox", { name: "Search commands" }).element(),
				);
				const firstItem = page.getByRole("menuitem", { name: "Linear" }).element();
				await vi.waitFor(() => {
					expect(firstItem).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", firstItem.id);
			});

			it("clears the automatic highlight when a typed query is cleared", async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: true },
					rootProps: { open: true },
					trigger: false,
					items: items("Rename", "Delete"),
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await userEvent.type(input, "del");
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant");
				});

				await userEvent.clear(input);

				await vi.waitFor(() => {
					expect(input).not.toHaveAttribute("aria-activedescendant");
				});
				expect(page.getByRole("menuitem", { name: "Rename" }).element()).not.toHaveAttribute(
					"data-highlighted",
				);
			});

			it("clears a navigated highlight when Clear is pressed", async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: true },
					rootProps: { open: true },
					trigger: false,
					clearLabel: "Clear filter",
					items: items("Rename", "Delete"),
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await userEvent.type(input, "e");
				await userEvent.keyboard("[ArrowDown]");
				const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
				await vi.waitFor(() => {
					expect(deleteItem).toHaveAttribute("data-highlighted");
				});

				await userEvent.click(page.getByLabelText("Clear filter", { exact: true }).element());

				await vi.waitFor(() => {
					expect(input).not.toHaveAttribute("aria-activedescendant");
				});
				expect(deleteItem).not.toHaveAttribute("data-highlighted");
			});

			it("restores the first item when an always-highlighted query is cleared", async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: "always" },
					rootProps: { open: true },
					trigger: false,
					items: items("Rename", "Delete"),
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await userEvent.type(input, "del");
				const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
				await vi.waitFor(() => {
					expect(deleteItem).toHaveAttribute("data-highlighted");
				});

				await userEvent.clear(input);

				const rename = page.getByRole("menuitem", { name: "Rename" }).element();
				await vi.waitFor(() => {
					expect(rename).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", rename.id);
			});

			it("clears the highlight when no items match", async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: true },
					rootProps: { open: true },
					trigger: false,
					items: items("Rename", "Delete"),
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await userEvent.type(input, "missing");

				await vi.waitFor(() => {
					expect(input).not.toHaveAttribute("aria-activedescendant");
				});
				expect(page.getByRole("menuitem").elements()).toHaveLength(0);
			});

			it("continues keyboard navigation from the automatic highlight and activates it", async () => {
				const onDelete = vi.fn();
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: true },
					rootProps: { open: true },
					trigger: false,
					items: [{ text: "Duplicate" }, { text: "Delete", props: { onclick: onDelete } }],
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await userEvent.type(input, "d");
				await vi.waitFor(() => {
					expect(page.getByRole("menuitem", { name: "Duplicate" }).element()).toHaveAttribute(
						"data-highlighted",
					);
				});

				await userEvent.keyboard("[ArrowDown][Enter]");

				expect(onDelete).toHaveBeenCalledTimes(1);
			});

			it("preserves navigation with an inline filter and a highlighted-item preview", async () => {
				const onActivate = vi.fn();

				await render(MenuFilterRootAPreview, { onActivate });
				const input = page.getByRole("searchbox").element();
				await vi.waitFor(() => expect(input).toHaveFocus());
				expect(page.getByTestId("preview").element()).toHaveTextContent("Rename");

				await userEvent.keyboard("[ArrowDown]");

				expect(input).toHaveAttribute(
					"aria-activedescendant",
					page.getByRole("menuitem", { name: "Delete" }).element().id,
				);
				expect(page.getByTestId("preview").element()).toHaveTextContent("Delete");

				await userEvent.keyboard("[Enter]");

				expect(onActivate).toHaveBeenCalledExactlyOnceWith("Delete");
			});

			it('preserves a pointer highlight when autoHighlight is "always"', async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: "always" },
					rootProps: { open: true },
					trigger: false,
					items: items("Rename", "Delete"),
				});

				const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
				await userEvent.hover(deleteItem);

				await vi.waitFor(() => {
					expect(deleteItem).toHaveAttribute("data-highlighted");
				});

				await userEvent.unhover(deleteItem);

				expect(deleteItem).toHaveAttribute("data-highlighted");
			});

			it('keeps the highlight when an item\'s text changes with autoHighlight="always"', async () => {
				const inbox = (count: number) => [
					{ text: `Inbox (${count})` },
					{ text: "Archive" },
					{ text: "Delete" },
				];
				const view = await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: "always" },
					rootProps: { open: true },
					trigger: false,
					items: inbox(1),
				});
				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				input.focus();
				await settle();
				await userEvent.keyboard("[ArrowDown][ArrowDown]");

				const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
				await vi.waitFor(() => {
					expect(deleteItem).toHaveAttribute("data-highlighted");
				});

				await view.rerender({ items: inbox(2) });

				expect(page.getByRole("menuitem", { name: "Inbox (2)" }).element()).toBeVisible();
				expect(deleteItem).toHaveAttribute("data-highlighted");
				expect(input).toHaveAttribute("aria-activedescendant", deleteItem.id);
			});

			it("keeps the automatic highlight when typing moves it out from under the pointer", async () => {
				await render(MenuFilterRootAMenu, {
					providerProps: { autoHighlight: true },
					rootProps: { open: true },
					trigger: false,
					items: items("Rename", "Delete"),
				});

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				input.focus();
				await settle();
				await userEvent.type(input, "e");
				const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
				await userEvent.hover(deleteItem);
				await vi.waitFor(() => {
					expect(input).toHaveAttribute("aria-activedescendant", deleteItem.id);
				});

				// Only Delete matches, so it moves to the top of the list, away from the resting pointer.
				await userEvent.keyboard("l");
				await vi.waitFor(() => {
					expect(page.getByRole("menuitem", { name: "Rename" }).query()).toBe(null);
				});
				dispatch(deleteItem, "pointerleave", { pointerType: "mouse" });

				expect(input).toHaveAttribute("aria-activedescendant", deleteItem.id);
			});

			it("supports a controlled query", async () => {
				await render(MenuFilterRootAControlled);
				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await userEvent.type(input, "del");

				const deleteItem = page.getByRole("menuitem", { name: "Delete" }).element();
				await vi.waitFor(() => {
					expect(deleteItem).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", deleteItem.id);
			});

			it("supports persistent always highlighting inside a filterable submenu", async () => {
				await render(MenuFilterRootAAlwaysSubmenu);

				const input = page.getByRole("searchbox", { name: "Filter destinations" }).element();
				const firstItem = page.getByRole("menuitem", { name: "Documents" }).element();
				await vi.waitFor(() => {
					expect(firstItem).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", firstItem.id);

				input.focus();
				await settle();
				await userEvent.keyboard("[ArrowUp]");

				const lastItem = page.getByRole("menuitem", { name: "Downloads" }).element();
				await vi.waitFor(() => {
					expect(lastItem).toHaveAttribute("data-highlighted");
				});
				expect(input).toHaveAttribute("aria-activedescendant", lastItem.id);
			});
		});
	});

	describe("prop: autoHighlight", () => {
		it("clears a pointer highlight on pointer leave by default", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				items: ["Rename"],
			});

			const item = page.getByRole("menuitem", { name: "Rename" }).element();
			await userEvent.hover(item);
			await vi.waitFor(() => {
				expect(item).toHaveAttribute("data-highlighted");
			});

			await userEvent.unhover(item);

			// The mirror of the `autoHighlight="always"` case, which retains the highlight.
			await vi.waitFor(() => {
				expect(item).not.toHaveAttribute("data-highlighted");
			});
		});
	});
});
