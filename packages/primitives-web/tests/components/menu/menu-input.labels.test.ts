// Menu.Input accessible names: supports a detached trigger in a filterable menu; uses the id from a
// custom trigger render element for popup labelling; uses an explicit popup label instead of the
// trigger label; uses an explicit label from the popup render element; releases a popup id override…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import MenuFilterRootBDetached from "./fixtures/menu-filter-root-b-detached.svelte";
import MenuFilterRootBSimple from "./fixtures/menu-filter-root-b-simple.svelte";
import MenuFilterRootCMenu from "./fixtures/menu-filter-root-c-menu.svelte";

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

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("filtering", () => {
		it("supports a detached trigger in a filterable menu", async () => {
			await render(MenuFilterRootBDetached);
			const trigger = page.getByRole("button", { name: "Fruit" }).element();

			expect(trigger).toHaveAttribute("aria-haspopup", "dialog");

			await userEvent.click(trigger);

			const popup = await vi.waitFor(() => page.getByRole("dialog", { name: "Fruit" }).element());
			const list = page.getByTestId("list").element();
			const input = page.getByRole("searchbox", { name: "Filter fruit" }).element();

			expect(trigger).toHaveAttribute("aria-controls", popup.id);
			expect(popup).toHaveAttribute("aria-labelledby", trigger.id);
			expect(list).toHaveAttribute("aria-labelledby", trigger.id);
			expect(page.getByRole("status").query()).toBe(null);

			await userEvent.type(input, "zz");

			await vi.waitFor(() => {
				expect(page.getByRole("status").element()).toHaveTextContent("No fruit found");
			});
		});

		it("uses the id from a custom trigger render element for popup labelling", async () => {
			await render(MenuFilterRootBSimple, {
				customTriggerId: "custom-trigger",
			});

			await userEvent.click(page.getByRole("button", { name: "Fruit" }).element());

			expect(await vi.waitFor(() => page.getByRole("dialog").element())).toHaveAttribute(
				"aria-labelledby",
				"custom-trigger",
			);
			expect(page.getByRole("menu").element()).toHaveAttribute("aria-labelledby", "custom-trigger");
		});

		it("uses an explicit popup label instead of the trigger label", async () => {
			await render(MenuFilterRootBSimple, {
				popupProps: { "aria-label": "Available commands" },
			});

			await userEvent.click(page.getByRole("button", { name: "Fruit" }).element());

			const popup = await vi.waitFor(() =>
				page.getByRole("dialog", { name: "Available commands" }).element(),
			);
			expect(popup).not.toHaveAttribute("aria-labelledby");
		});

		it("uses an explicit label from the popup render element", async () => {
			await render(MenuFilterRootBSimple, {
				popupRenderLabel: "Available commands",
			});

			await userEvent.click(page.getByRole("button", { name: "Fruit" }).element());

			const popup = await vi.waitFor(() =>
				page.getByRole("dialog", { name: "Available commands" }).element(),
			);
			expect(popup).not.toHaveAttribute("aria-labelledby");
		});

		it("releases a popup id override when the prop is removed", async () => {
			const view = await render(MenuFilterRootBSimple, {
				rootProps: { defaultOpen: true },
				popupProps: { id: "custom-popup" },
			});
			const trigger = page.getByRole("button", { name: "Fruit" }).element();
			const popup = page.getByRole("dialog").element();
			expect(popup).toHaveAttribute("id", "custom-popup");

			await view.rerender({ popupProps: {} });

			await vi.waitFor(() => {
				expect(popup).not.toHaveAttribute("id", "custom-popup");
			});
			expect(trigger.getAttribute("aria-controls")).toBe(popup.id);
			expect(page.getByRole("menuitem", { name: "Apple" }).element().id).not.toBe("");
		});
	});

	describe("accessible names", () => {
		it("does not point the popup or list at a trigger that never rendered", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				trigger: false,
				items: ["Rename"],
			});

			expect(page.getByRole("dialog").element()).not.toHaveAttribute("aria-labelledby");
			expect(page.getByRole("menu").element()).not.toHaveAttribute("aria-labelledby");
		});

		it("labels the list with the trigger when no label is given", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				items: ["Rename"],
			});

			const trigger = page.getByRole("button", { name: "Actions" }).element();
			expect(page.getByRole("menu").element()).toHaveAttribute("aria-labelledby", trigger.id);
		});

		it("keeps a list label supplied through a render element", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				listProps: { "aria-label": "Commands" },
				items: ["Rename"],
			});

			const list = page.getByRole("menu").element();
			expect(list).toHaveAttribute("aria-label", "Commands");
			expect(list).not.toHaveAttribute("aria-labelledby");
		});

		it("omits aria-controls when the list renders with an explicitly empty id", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				listProps: { id: "" },
				items: ["Rename"],
			});

			const input = page.getByRole("searchbox", { name: "Filter actions" }).element();
			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-controls");
			});
			expect(page.getByRole("menu").element().id).toBe("");
		});

		it("omits the list label when the trigger renders with an explicitly empty id", async () => {
			await render(MenuFilterRootCMenu, {
				rootProps: { defaultOpen: true },
				triggerProps: { id: "" },
				items: ["Rename"],
			});

			const list = page.getByRole("menu").element();
			await vi.waitFor(() => {
				expect(list).not.toHaveAttribute("aria-labelledby");
			});
			expect(page.getByRole("dialog").element()).not.toHaveAttribute("aria-labelledby");
		});
	});
});
