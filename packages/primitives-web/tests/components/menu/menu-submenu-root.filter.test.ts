// Menu.SubmenuRoot filtering: closes when the pointer sweeps off the trigger; closes when the
// pointer leaves the submenu popup; closes and resets after a query was typed into the hover-opened
// submenu; renders the controlled query and reports changes; keeps the uncontrolled query when the…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import MenuFilterRootCNested from "./fixtures/menu-filter-root-c-nested.svelte";
import MenuFilterSubmenuHorizontal from "./fixtures/menu-filter-submenu-horizontal.svelte";
import MenuFilterSubmenuMore from "./fixtures/menu-filter-submenu-more.svelte";
import MenuFilterSubmenuPlainParent from "./fixtures/menu-filter-submenu-plain-parent.svelte";
import MenuFilterSubmenuQuery from "./fixtures/menu-filter-submenu-query.svelte";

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

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

/**
 * Waits for the opening's focus: both menus open by default, and the outer one's initial focus,
 * queued for the next frame, lands on its input last. An edit sent before it can lose focus midway.
 */
async function settleOpeningFocus() {
	await expect.element(page.getByRole("searchbox", { name: "Filter actions" })).toHaveFocus();
}

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("hover-opened submenu ownership", () => {
		const hoverMenu = {
			rootProps: {},
			positionerProps: { sideOffset: 8 },
			rootItems: ["Rename", "Duplicate"],
			submenuLabel: "Share",
			submenuInputLabel: "Filter sharing options",
			submenuItems: ["Email"],
			submenuTriggerProps: { delay: 0 },
			submenuPositionerProps: { sideOffset: 4 },
		};

		async function openAndHoverTrigger() {
			await userEvent.click(page.getByRole("button", { name: "Actions" }).element());
			await vi.waitFor(() => page.getByRole("searchbox", { name: "Filter actions" }).element());
			await userEvent.hover(page.getByRole("menuitem", { name: "Share" }).element());
			const submenuInput = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter sharing options" }).element(),
			);
			dispatch(submenuInput, "mousemove");
			return submenuInput;
		}

		it("closes when the pointer sweeps off the trigger", async () => {
			await render(MenuFilterRootCNested, hoverMenu);
			await openAndHoverTrigger();

			await userEvent.hover(page.getByRole("menuitem", { name: "Rename" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter sharing options" }).query()).toBe(null);
			});
		});

		it("closes when the pointer leaves the submenu popup", async () => {
			await render(MenuFilterRootCNested, hoverMenu);
			await openAndHoverTrigger();

			await userEvent.hover(
				await vi.waitFor(() => page.getByRole("menuitem", { name: "Email" }).element()),
			);
			await userEvent.hover(page.getByRole("menuitem", { name: "Duplicate" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter sharing options" }).query()).toBe(null);
			});
		});

		it("closes and resets after a query was typed into the hover-opened submenu", async () => {
			await render(MenuFilterRootCNested, hoverMenu);
			const submenuInput = await openAndHoverTrigger();

			// The hover hand-off makes the submenu input the typing target.
			await vi.waitFor(() => {
				expect(submenuInput).toHaveFocus();
			});
			(submenuInput as HTMLInputElement).value = "em";
			dispatch(submenuInput, "input");
			await vi.waitFor(() => {
				expect(submenuInput).toHaveValue("em");
			});

			await userEvent.hover(page.getByRole("menuitem", { name: "Rename" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter sharing options" }).query()).toBe(null);
			});

			// Reopening starts from an empty query rather than the previous one.
			await userEvent.hover(page.getByRole("menuitem", { name: "Share" }).element());
			const reopenedInput = await vi.waitFor(() =>
				page
					.getByRole("searchbox", {
						name: "Filter sharing options",
					})
					.element(),
			);
			await vi.waitFor(() => {
				expect(reopenedInput).toHaveValue("");
			});
		});
	});
});

describe("<Menu.FilterProvider><Menu.SubmenuRoot/></Menu.FilterProvider>", () => {
	beforeEach(resetBrowserPointer);

	describe("prop: value", () => {
		it("renders the controlled query and reports changes", async () => {
			const onValueChange = vi.fn();
			await render(MenuFilterSubmenuQuery, {
				mode: "controlled",
				onValueChange,
			});

			const input = page.getByRole("searchbox", { name: "Filter folders" }).element();
			expect(input).toHaveValue("pro");
			expect(page.getByRole("menuitem", { name: "Archive" }).query()).toBe(null);
			await settleOpeningFocus();

			await userEvent.clear(input);

			expect(onValueChange).toHaveBeenCalledWith("", "input-clear");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Archive" }).element()).not.toBe(null);
			});
		});

		it("keeps the uncontrolled query when the change is canceled", async () => {
			const onInput = vi.fn();
			await render(MenuFilterSubmenuQuery, { mode: "cancel" });

			const input = page.getByRole("searchbox", { name: "Filter folders" }).element();
			input.addEventListener("input", onInput);
			await settleOpeningFocus();
			await userEvent.type(input, "x");

			expect(onInput).toHaveBeenCalled();
			expect(input).toHaveValue("pro");
		});
	});

	describe("inside a plain parent menu", () => {
		it("closes with Escape and returns focus to the highlighted trigger", async () => {
			await render(MenuFilterSubmenuPlainParent);

			const trigger = page.getByTestId("submenu-trigger").element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => {
				expect(page.getByTestId("submenu-list").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			expect(trigger).toHaveAttribute("data-highlighted");
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).not.toBe(null);
		});

		it("opens with the cross-axis key and focuses the submenu input", async () => {
			await render(MenuFilterSubmenuPlainParent);

			const trigger = page.getByTestId("submenu-trigger").element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
		});

		it("closes with the cross-axis close key and returns focus to the trigger", async () => {
			await render(MenuFilterSubmenuPlainParent);

			const trigger = page.getByTestId("submenu-trigger").element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			await userEvent.keyboard("{ArrowLeft}");

			await vi.waitFor(() => {
				expect(page.getByTestId("submenu-list").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});
		});

		it("hands the cursor back to the submenu input when the open key repeats", async () => {
			await render(MenuFilterSubmenuPlainParent);

			const trigger = page.getByTestId("submenu-trigger").element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});

			// Move real focus back onto the trigger, then press the open key again while the submenu
			// is still open: it must re-enter rather than reopen.
			trigger.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			expect(page.getByTestId("submenu-list").element()).not.toBe(null);
		});

		it("keeps the automatic highlight when the keyboard enters a hover-opened submenu", async () => {
			await render(MenuFilterSubmenuPlainParent, {
				providerProps: { autoHighlight: "always" },
				triggerProps: { delay: 0 },
				withDelete: false,
			});

			const trigger = page.getByTestId("submenu-trigger").element();
			await userEvent.hover(trigger);
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);
			const projects = page.getByRole("menuitem", { name: "Projects" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", projects.id);
			});
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});

			await userEvent.keyboard("{ArrowRight}");

			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			expect(input).toHaveAttribute("aria-activedescendant", projects.id);
		});

		it("moves along the parent list with the main-axis keys", async () => {
			await render(MenuFilterSubmenuPlainParent);

			const trigger = page.getByTestId("submenu-trigger").element();
			trigger.focus();
			await settle();

			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Delete" }).element()).toHaveFocus();
			});
		});

		it("closes when the close key arrives while the trigger holds focus", async () => {
			await render(MenuFilterSubmenuPlainParent);

			const trigger = page.getByTestId("submenu-trigger").element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("{ArrowRight}");

			await vi.waitFor(() => page.getByRole("searchbox", { name: "Filter folders" }).element());

			// Put real focus back on the trigger, then press the close key there rather than in the
			// submenu popup.
			trigger.focus();
			await settle();
			await userEvent.keyboard("{ArrowLeft}");

			await vi.waitFor(() => {
				expect(page.getByTestId("submenu-list").query()).toBe(null);
			});
		});

		it("keeps focus in the submenu input when the pointer crosses the trigger again", async () => {
			await render(MenuFilterSubmenuPlainParent, {
				triggerProps: { delay: 0 },
				withDelete: false,
			});

			const trigger = page.getByTestId("submenu-trigger").element();
			await userEvent.hover(trigger);
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter folders" }).element(),
			);

			// The pointer enters the submenu and typing starts.
			dispatch(input, "mousemove");
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			await userEvent.keyboard("ar");
			expect(input).toHaveValue("ar");

			// Crossing the trigger must not interrupt typing in the submenu.
			dispatch(trigger, "mousemove");
			await nextFrame();
			await nextFrame();
			await settle();
			expect(input).toHaveFocus();
			await userEvent.keyboard("c");
			expect(input).toHaveValue("arc");
			expect(page.getByRole("menuitem", { name: "Archive" }).element()).toBeVisible();
		});

		it("leaves a key that is neither an axis nor an activation key to the parent", async () => {
			await render(MenuFilterSubmenuPlainParent);

			const trigger = page.getByTestId("submenu-trigger").element();
			trigger.focus();
			await settle();

			await userEvent.keyboard("{Home}");

			// The submenu must not open, and the parent's own Home handling still runs.
			expect(page.getByTestId("submenu-list").query()).toBe(null);
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Rename" }).element()).toHaveFocus();
			});
		});
	});
});

describe("filtered submenu trigger navigation", () => {
	it("prevents native scrolling when moving along the parent menu", async () => {
		await render(MenuFilterSubmenuMore, { withNext: true });
		const trigger = page.getByRole("menuitem", { name: "More" }).element();
		trigger.focus();
		await settle();
		expect(dispatch(trigger, "keydown", { key: "ArrowDown" })).toBe(false);
		expect(page.getByRole("menuitem", { name: "Next" }).element()).toHaveFocus();
	});
});

describe("closing a filtered submenu from the keyboard", () => {
	it("ignores a close key that composes text in the submenu input", async () => {
		await render(MenuFilterSubmenuMore);

		page.getByRole("menuitem", { name: "More" }).element().focus();
		await settle();
		await userEvent.keyboard("[ArrowRight]");
		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter child actions" }).element(),
		);
		await vi.waitFor(() => {
			expect(input).toHaveFocus();
		});

		dispatch(input, "keydown", { key: "ArrowLeft", keyCode: 229, which: 229 });

		// The popup can stay mounted through an exit animation, so check the open state itself.
		expect(page.getByRole("menuitem", { name: "More" }).element()).toHaveAttribute(
			"data-popup-open",
		);
		expect(input).toHaveFocus();
	});

	it.each([
		{ parentFilterable: false, submenuFilterable: true },
		{ parentFilterable: true, submenuFilterable: false },
		{ parentFilterable: true, submenuFilterable: true },
	])(
		"moves a horizontal parent on when a vertical submenu closes on its main-axis key (filterable parent: $parentFilterable, filterable submenu: $submenuFilterable)",
		async ({ parentFilterable, submenuFilterable }) => {
			await render(MenuFilterSubmenuHorizontal, {
				parentFilterable,
				submenuFilterable,
			});

			page.getByRole("button", { name: "Actions" }).element().focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			const initialFocus = parentFilterable
				? await vi.waitFor(() => page.getByRole("searchbox", { name: "Filter actions" }).element())
				: await vi.waitFor(() => page.getByRole("menuitem", { name: "First" }).element());
			await vi.waitFor(() => expect(initialFocus).toHaveFocus());
			await userEvent.keyboard("[ArrowRight]");
			const trigger = page.getByRole("menuitem", { name: "More" }).element();
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("data-highlighted");
			});

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => page.getByTestId("submenu").element());
			// The submenu takes focus (its first item, or its input) a frame after it opens.
			await vi.waitFor(() => {
				expect(
					submenuFilterable
						? page.getByRole("searchbox", { name: "Filter child actions" }).element()
						: page.getByRole("menuitem", { name: "Child" }).element(),
				).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(page.getByTestId("submenu").query()).toBe(null);
			});
			expect(page.getByRole("menuitem", { name: "First" }).element()).toHaveAttribute(
				"data-highlighted",
			);
			expect(trigger).not.toHaveAttribute("data-highlighted");
		},
	);

	it.each([false, true])(
		"does not wrap a filterable parent when closing from its first item (filterable submenu: %s)",
		async (submenuFilterable) => {
			await render(MenuFilterSubmenuHorizontal, {
				parentFilterable: true,
				submenuFilterable,
				before: [],
				after: ["Middle", "Last"],
			});

			page.getByRole("button", { name: "Actions" }).element().focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			const trigger = page.getByRole("menuitem", { name: "More" }).element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", trigger.id);
			});

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => page.getByTestId("submenu").element());
			// The submenu takes focus (its first item, or its input) a frame after it opens.
			await vi.waitFor(() => {
				expect(
					submenuFilterable
						? page.getByRole("searchbox", { name: "Filter child actions" }).element()
						: page.getByRole("menuitem", { name: "Child" }).element(),
				).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(page.getByTestId("submenu").query()).toBe(null);
			});
			expect(input).toHaveFocus();
			expect(input).toHaveAttribute("aria-activedescendant", trigger.id);
			expect(page.getByRole("menuitem", { name: "Last" }).element()).not.toHaveAttribute(
				"data-highlighted",
			);
		},
	);

	it("moves a filterable parent on when a submenu portaled into a shadow root closes", async () => {
		const host = document.createElement("div");
		document.body.append(host);
		const shadowRoot = host.attachShadow({ mode: "open" });

		try {
			await render(MenuFilterSubmenuHorizontal, {
				parentFilterable: true,
				submenuFilterable: false,
				container: shadowRoot,
			});

			page.getByRole("button", { name: "Actions" }).element().focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowRight]");
			const trigger = page.getByRole("menuitem", { name: "More" }).element();
			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("data-highlighted");
			});

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(shadowRoot.querySelector('[data-testid="submenu"]')).not.toBe(null);
			});
			// The submenu focuses its first item a frame after it opens.
			await vi.waitFor(() => {
				expect(shadowRoot.activeElement?.textContent).toBe("Child");
			});
			await userEvent.keyboard("[ArrowLeft]");

			await vi.waitFor(() => {
				expect(shadowRoot.querySelector('[data-testid="submenu"]')).toBe(null);
			});
			expect(page.getByRole("menuitem", { name: "First" }).element()).toHaveAttribute(
				"data-highlighted",
			);
		} finally {
			host.remove();
		}
	});
});
