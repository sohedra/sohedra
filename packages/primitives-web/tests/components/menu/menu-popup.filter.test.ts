// Menu.Popup filtering: leaves focus on the list when the input did not have it; returns focus with
// the close key. A press that focuses the list hands focus back: the shared filterable-popup
// conformance cases (menu.conformance.test.ts).

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuFilterPopupMenu from "./fixtures/menu-filter-popup-menu.svelte";

describe("<Menu.Popup /> filter input focus", () => {
	function renderFilterMenu() {
		return render(MenuFilterPopupMenu);
	}

	it("leaves focus on the list when the input did not have it", async () => {
		await renderFilterMenu();

		const list = page.getByRole("menu").element();
		// A touch open leaves the input unfocused so the on-screen keyboard stays closed.
		page.getByRole("searchbox").element().blur();
		await settle();
		list.focus();
		await settle();

		expect(list).toHaveFocus();
	});

	it.each([
		["vertical", "ltr", "ArrowLeft"],
		["vertical", "rtl", "ArrowRight"],
		["horizontal", "ltr", "ArrowUp"],
		["horizontal", "rtl", "ArrowUp"],
	] as const)("returns focus with the %s %s close key", async (orientation, direction, key) => {
		await render(MenuFilterPopupMenu, {
			withExtraAction: true,
			orientation,
			direction,
		});

		const action = page.getByRole("button", { name: "Extra action" }).element();
		action.focus();
		await settle();
		expect(action).toHaveFocus();
		dispatch(action, "keydown", { key });
		expect(page.getByRole("searchbox").element()).toHaveFocus();
	});

	it.each([
		["ArrowDown", "Rename"],
		["ArrowUp", "Delete"],
	])("moves one item with %s on another control, to %s", async (key, name) => {
		await render(MenuFilterPopupMenu, { withExtraAction: true });

		page.getByRole("button", { name: "Extra action" }).element().focus();
		await userEvent.keyboard(`{${key}}`);
		await settle();

		expect(page.getByRole("searchbox").element()).toHaveFocus();
		expect(page.getByRole("menuitem", { name }).element()).toHaveAttribute("data-highlighted");
	});
});
