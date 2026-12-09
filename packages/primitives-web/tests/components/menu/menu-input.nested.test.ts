// Menu.Input nested popups: keeps submenu filtering updated during the exit transition; focuses the
// input when a filterable submenu opens with the keyboard; opens a virtually focused submenu with
// the keyboard; keeps cross-axis keys as caret keys while the submenu query is not empty…

import type {} from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import MenuFilterRootBExitSubmenu from "./fixtures/menu-filter-root-b-exit-submenu.svelte";
import MenuFilterRootBFilterableSubmenu from "./fixtures/menu-filter-root-b-filterable-submenu.svelte";
import MenuFilterRootBNested from "./fixtures/menu-filter-root-b-nested.svelte";
import MenuFilterScopingPlainSubmenu from "./fixtures/menu-filter-scoping-plain-submenu.svelte";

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

/** A filterable "Move to folder" submenu with its input and a "Documents" item. */
const folders = {
	label: "Move to folder",
	inputLabel: "Filter folders",
	items: ["Documents"],
};

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("filtering", () => {
		it("keeps submenu filtering updated during the exit transition", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			onTestFinished(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});

			const view = await render(MenuFilterRootBExitSubmenu, {
				submenuOpen: true,
				items: ["Apple", "Banana"],
			});
			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();
			await userEvent.click(input);
			await userEvent.type(input, "ap");
			await vi.waitFor(() => {
				expect(input).toHaveValue("ap");
			});
			await view.rerender({ submenuOpen: false });

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => {
				expect(popup).toHaveAttribute("data-ending-style");
			});
			expect(input).toHaveValue("ap");
			await view.rerender({ items: ["Apple", "Banana", "Apricot"] });
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Apricot" }).element()).toBeVisible();
			});
			expect(page.getByRole("menuitem", { name: "Banana" }).query()).toBe(null);

			popup.getAnimations().forEach((animation) => animation.finish());
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});

			await userEvent.click(page.getByRole("menuitem", { name: "Fruit" }).element());
			expect(
				await vi.waitFor(() => page.getByRole("searchbox", { name: "Filter fruit" }).element()),
			).toHaveValue("");
			expect(
				await vi.waitFor(() => page.getByRole("menuitem", { name: "Banana" }).element()),
			).toBeVisible();
		});

		it("focuses the input when a filterable submenu opens with the keyboard", async () => {
			await render(MenuFilterRootBFilterableSubmenu);
			const parentMenu = page.getByRole("menu").element();

			await vi.waitFor(() => {
				expect(parentMenu).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowRight]");

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			expect(input).not.toHaveAttribute("data-highlighted");
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Documents" }).element().id,
			);

			const item = page.getByText("Documents", { exact: true }).element();
			await userEvent.hover(item);
			expect(input).toHaveAttribute("aria-activedescendant", item.id);
			expect(input).toHaveAttribute("data-highlighted");

			await userEvent.hover(input);
			expect(input).not.toHaveAttribute("aria-activedescendant");
			expect(input).toHaveAttribute("data-highlighted");

			await userEvent.keyboard("[ArrowDown]");
			expect(input).not.toHaveAttribute("data-highlighted");

			await userEvent.keyboard("[ArrowUp]");
			expect(input).not.toHaveAttribute("aria-activedescendant");
			expect(input).toHaveAttribute("data-highlighted");
		});

		it("opens a virtually focused submenu with the keyboard", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [folders],
				after: ["Delete"],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown]");

			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);

			await userEvent.keyboard("[ArrowRight]");

			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});
			expect(submenuInput).not.toHaveAttribute("data-highlighted");
			expect(submenuInput).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("menuitem", { name: "Documents" }).element().id,
			);
			expect(parentInput).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);

			await userEvent.keyboard("[ArrowDown]");

			const nextItem = page.getByRole("menuitem", { name: "Delete" }).element();
			expect(parentInput).toHaveAttribute("aria-activedescendant", nextItem.id);
		});

		it.each([false, true])(
			"keeps cross-axis keys as caret keys while the submenu query is not empty (autoHighlight: %s)",
			async (autoHighlight) => {
				await render(MenuFilterRootBNested, {
					submenus: [{ ...folders, providerProps: { autoHighlight } }],
				});

				const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await vi.waitFor(() => {
					expect(parentInput).toHaveFocus();
				});

				await userEvent.keyboard("[ArrowDown][ArrowRight]");

				const submenuInput = (await vi.waitFor(() =>
					page
						.getByRole("searchbox", {
							name: "Filter folders",
						})
						.element(),
				)) as HTMLInputElement;
				await vi.waitFor(() => {
					expect(submenuInput).toHaveFocus();
				});

				await userEvent.keyboard("doc");
				expect(submenuInput).toHaveValue("doc");

				// Editing the query must not leave the submenu; the caret moves instead.
				await userEvent.keyboard("[ArrowLeft]");

				expect(submenuInput).toHaveFocus();
				expect(submenuInput.selectionStart).toBe(2);
				expect(submenuInput).toHaveValue("doc");
			},
		);

		it("does not reclaim focus when a controlled submenu closes after focus moves outside", async () => {
			const view = await render(MenuFilterRootBNested, {
				rootProps: { modal: false },
				submenus: [{ ...folders, bindOpen: true }],
				submenuOpen: false,
				withOutside: true,
			});
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown][ArrowRight]");
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter folders" }).element()).toHaveFocus();
			});

			const outside = page.getByRole("button", { name: "Outside" }).element();
			outside.focus();
			await settle();
			await view.rerender({ submenuOpen: false });

			await vi.waitFor(() => {
				expect(outside).toHaveFocus();
			});
		});

		it("opens a submenu from a filterable submenu input", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [
					{
						...folders,
						items: [],
						nested: { label: "More folders", items: ["Archive"] },
					},
				],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown][ArrowRight]");

			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			dispatch(submenuInput, "mousemove");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});

			const nestedTrigger = page.getByRole("menuitem", { name: "More folders" }).element();
			expect(submenuInput).toHaveAttribute("aria-activedescendant", nestedTrigger.id);

			await userEvent.keyboard("[ArrowRight]");

			const nestedItem = await vi.waitFor(() =>
				page.getByRole("menuitem", { name: "Archive" }).element(),
			);
			await vi.waitFor(() => {
				expect(nestedItem).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(submenuInput).toHaveAttribute("aria-activedescendant", nestedTrigger.id);
			});

			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);
			});
		});

		it("opens a virtually focused submenu with Enter from the input", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [
					{
						label: "Share",
						inputLabel: "Filter sharing options",
						items: ["Email"],
					},
				],
				after: ["Delete"],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			const submenuTrigger = page.getByRole("menuitem", { name: "Share" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);
			});

			await userEvent.keyboard("[Enter]");

			const submenuInput = page
				.getByRole("searchbox", { name: "Filter sharing options" })
				.element();
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});
			expect(parentInput).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);

			await userEvent.keyboard("[ArrowDown]");

			const nextItem = page.getByRole("menuitem", { name: "Delete" }).element();
			expect(parentInput).toHaveAttribute("aria-activedescendant", nextItem.id);
		});

		it("does not reopen a stale submenu with a cross-axis key", async () => {
			await render(MenuFilterRootBNested, {
				before: ["Rename"],
				submenus: [
					{
						label: "Share",
						inputLabel: "Filter sharing options",
						items: ["Email"],
					},
					{
						label: "Export",
						inputLabel: "Filter export options",
						items: ["PDF"],
					},
				],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowRight]");
			await vi.waitFor(() => {
				expect(
					page.getByRole("searchbox", { name: "Filter sharing options" }).element(),
				).toHaveFocus();
			});

			await userEvent.keyboard("[Escape]");
			const shareTrigger = page.getByRole("menuitem", { name: "Share" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			expect(input).toHaveAttribute("aria-activedescendant", shareTrigger.id);

			await userEvent.keyboard("[ArrowUp]");
			const item = page.getByRole("menuitem", { name: "Rename" }).element();
			expect(input).toHaveFocus();
			expect(input).toHaveAttribute("aria-activedescendant", item.id);

			await userEvent.keyboard("[ArrowRight]");
			expect(page.getByRole("searchbox", { name: "Filter sharing options" }).query()).toBe(null);

			await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowRight]");
			expect(page.getByRole("searchbox", { name: "Filter sharing options" }).query()).toBe(null);
			await vi.waitFor(() => {
				expect(
					page.getByRole("searchbox", { name: "Filter export options" }).element(),
				).toHaveFocus();
			});
		});

		it("moves focus into the submenu input once the pointer enters it", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [{ ...folders, triggerProps: { delay: 0 } }],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await userEvent.hover(submenuTrigger);

			// Hovering only opens the submenu; the parent input keeps focus until the pointer enters.
			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			expect(parentInput).toHaveFocus();

			dispatch(submenuInput, "mousemove");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});
			expect(submenuInput).toHaveAttribute("data-highlighted");
			expect(submenuInput).not.toHaveAttribute("aria-activedescendant");
			// The parent keeps the trigger highlighted as the submenu's origin.
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);
		});

		it("closes a hover-opened submenu from a virtually focused parent", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [{ ...folders, triggerProps: { delay: 0 } }],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await userEvent.hover(submenuTrigger);

			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			dispatch(submenuInput, "mousemove");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);

			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter folders" }).query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			expect(parentInput).toHaveAttribute("aria-activedescendant", submenuTrigger.id);
		});

		it("focuses the first item when entering a hover-opened submenu from a filterable menu", async () => {
			await render(MenuFilterRootBNested, {
				submenus: [
					{
						label: "Move to folder",
						filterable: false,
						items: ["Documents", "Downloads"],
						triggerProps: { delay: 0 },
					},
				],
			});

			const parentInput = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(parentInput).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown]");
			const submenuTrigger = page.getByRole("menuitem", { name: "Move to folder" }).element();
			await userEvent.hover(submenuTrigger);

			const firstItem = await vi.waitFor(() =>
				page.getByRole("menuitem", { name: "Documents" }).element(),
			);
			// Focus moves are scheduled in a frame, so let one pass before asserting it never happens.
			await nextFrame();
			await settle();
			expect(parentInput).toHaveFocus();

			await userEvent.keyboard("[ArrowRight]");

			await vi.waitFor(() => {
				expect(firstItem).toHaveFocus();
			});
		});
	});

	describe("leaving a plain submenu while it animates out", () => {
		it.each(["ArrowLeft", "Escape"])(
			"highlights the trigger as soon as %s closes the submenu",
			async (key) => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
				await render(MenuFilterScopingPlainSubmenu, { exiting: true });

				const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
				await vi.waitFor(() => {
					expect(input).toHaveFocus();
				});
				await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowRight]");
				await vi.waitFor(() => {
					expect(page.getByRole("menuitem", { name: "Email" }).element()).toHaveFocus();
				});

				await userEvent.keyboard(`[${key}]`);

				expect(page.getByTestId("submenu").element()).toHaveAttribute("data-ending-style");
				expect(input).toHaveFocus();
				expect(page.getByRole("menuitem", { name: "Share" }).element()).toHaveAttribute(
					"data-highlighted",
				);
				expect(input).not.toHaveAttribute("data-highlighted");
			},
		);

		it("keeps focus off the input while an item press closes the whole menu", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			await render(MenuFilterScopingPlainSubmenu, { exiting: true });

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowDown][ArrowDown][ArrowRight]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Email" }).element()).toHaveFocus();
			});

			await userEvent.keyboard("[Enter]");

			expect(page.getByTestId("submenu").element()).toHaveAttribute("data-ending-style");
			expect(input).toBeInTheDocument();
			expect(input).not.toHaveFocus();
		});

		// WebKit: a hover is a motionless mousemove there, which list navigation ignores (the
		// `isStationaryWebKitPointer`), so the item never highlights.
		it.skipIf(server.browser === "webkit")(
			"returns focus to the input as soon as the pointer closes the submenu",
			async () => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
				await render(MenuFilterScopingPlainSubmenu, { exiting: true });

				// The bare instance skips user-event's pointer-events check, which a popup opened by hover
				// fails while it transitions in.
				await userEvent.hover(page.getByRole("menuitem", { name: "Share" }).element());
				await settle();
				const email = await vi.waitFor(() =>
					page.getByRole("menuitem", { name: "Email" }).element(),
				);
				await userEvent.hover(email);
				await settle();
				await vi.waitFor(() => {
					expect(email).toHaveFocus();
				});

				await userEvent.hover(page.getByRole("menuitem", { name: "Rename" }).element());
				await settle();
				await vi.waitFor(() => {
					expect(page.getByTestId("submenu").element()).toHaveAttribute("data-ending-style");
				});
				expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
			},
		);
	});
});
