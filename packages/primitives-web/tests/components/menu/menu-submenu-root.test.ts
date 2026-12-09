// Menu.SubmenuRoot: a press on its trigger with and without hover opening, by mouse, touch and pen,
// and where focus goes after it; keyboard activation into a hover-opened submenu; and its close key
// on the parent's main axis moving the parent's highlight.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import MenuFilterSubmenuPointerFocus from "./fixtures/menu-filter-submenu-pointer-focus.svelte";
import MenuSubmenuTestMenu from "./fixtures/menu-submenu-test-menu.svelte";

async function waitForParentFocus(filteredParent: boolean) {
	const owner = filteredParent
		? page.getByRole("searchbox", { name: "Filter actions" }).element()
		: page.getByTestId("parent-list").element();
	await vi.waitFor(() => expect(owner).toHaveFocus());
}

async function press(trigger: Element, pointerType: string) {
	dispatch(trigger, "pointerdown", {
		pointerType,
		width: 10,
		height: 10,
		pressure: 0.5,
	});
	dispatch(trigger, "mousedown", { detail: 1 });
	await nextFrame();
	await settle();
	dispatch(trigger, "pointerup", { pointerType });
	dispatch(trigger, "mouseup", { detail: 1 });
	dispatch(trigger, "click", { detail: 1 });
}

describe.each([false, true])("submenu pointer focus with filteredParent=%s", (filteredParent) => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it.each(["mouse", "touch", "pen"])(
		"handles a %s press without hover opening",
		async (pointerType) => {
			await render(MenuFilterSubmenuPointerFocus, {
				filteredParent,
				openOnHover: false,
			});
			await waitForParentFocus(filteredParent);
			await press(page.getByRole("menuitem", { name: "More" }).element(), pointerType);
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter more actions" }).element(),
			);
			await nextFrame();
			await settle();
			await vi.waitFor(() => expect(input.matches(":focus")).toBe(pointerType === "mouse"));
		},
	);

	it("does not focus the input after a touch press with hover opening enabled", async () => {
		await render(MenuFilterSubmenuPointerFocus, { filteredParent });
		await waitForParentFocus(filteredParent);
		await press(page.getByRole("menuitem", { name: "More" }).element(), "touch");
		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter more actions" }).element(),
		);
		await nextFrame();
		await settle();
		expect(input).not.toHaveFocus();
	});

	it.each(["mouse", "touch", "pen"])(
		"does not focus a hover-opened input on a %s press",
		async (pointerType) => {
			await render(MenuFilterSubmenuPointerFocus, { filteredParent });
			await waitForParentFocus(filteredParent);
			const trigger = page.getByRole("menuitem", { name: "More" }).element();
			await userEvent.hover(trigger);
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter more actions" }).element(),
			);
			await nextFrame();
			await settle();
			expect(input).not.toHaveFocus();
			await press(trigger, pointerType);
			await nextFrame();
			await settle();
			expect(input).not.toHaveFocus();
		},
	);

	it("lets keyboard activation enter a hover-opened submenu", async () => {
		await render(MenuFilterSubmenuPointerFocus, { filteredParent });
		await waitForParentFocus(filteredParent);
		const trigger = page.getByRole("menuitem", { name: "More" }).element();
		await userEvent.hover(trigger);
		const input = await vi.waitFor(() =>
			page.getByRole("searchbox", { name: "Filter more actions" }).element(),
		);
		await nextFrame();
		await settle();
		expect(input).not.toHaveFocus();
		dispatch(trigger, "click", { detail: 0 });
		await vi.waitFor(() => expect(input).toHaveFocus());
	});
});

describe("submenu close key on the parent's main axis", () => {
	it("moves a horizontal parent's highlight with ArrowLeft from a vertical submenu", async () => {
		await render(MenuSubmenuTestMenu, {
			open: true,
			rootProps: { orientation: "horizontal" },
			beforeItems: ["A"],
			afterItems: ["B"],
		});

		const more = page.getByRole("menuitem", { name: "More" }).element();
		more.focus();
		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Alpha" }).element()).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowLeft}");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "A" }).element()).toHaveFocus();
		});
		expect(page.getByTestId("submenu").query()).toBe(null);
	});

	it("moves a vertical parent's highlight with ArrowUp from a horizontal submenu", async () => {
		await render(MenuSubmenuTestMenu, {
			open: true,
			submenuRootProps: { orientation: "horizontal" },
			beforeItems: ["A"],
			afterItems: ["B"],
		});

		const more = page.getByRole("menuitem", { name: "More" }).element();
		more.focus();
		await userEvent.keyboard("{ArrowRight}");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Alpha" }).element()).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowUp}");

		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "A" }).element()).toHaveFocus();
		});
		expect(page.getByTestId("submenu").query()).toBe(null);
	});
});
