// A Popover with a popup nested in its own: a popover in its tree (kept mounted, unmounted while
// open, opened on hover), a menu whose triggers it holds, a select or menu whose close keeps the
// content tabbable, and a preview card or tooltip from another tree.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, scriptedClick } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { fakeHover } from "../../kit/kit-hover.js";
import PopoverMenuTriggers from "./fixtures/popover-menu-triggers.svelte";
import PopoverNested from "./fixtures/popover-nested.svelte";
import PopoverSelectInDialog from "./fixtures/popover-select-in-dialog.svelte";

const parent = () => page.getByTestId("parent");
const child = () => page.getByTestId("child");
const parentPositioner = () => page.getByTestId("parent-positioner").element();

/** The pointer leaves `from` for `to`, and enters `to`. */
function moveInto(from: Element, to: Element) {
	dispatch(from, "mouseleave", { relatedTarget: to });
	dispatch(to, "mouseenter");
}

/** Opens the parent on hover and moves the pointer into its positioner. */
async function hoverParentOpen() {
	const trigger = page.getByRole("button", { name: "Parent" }).element();
	fakeHover(trigger);
	await settle();
	moveInto(trigger, parentPositioner());
	await settle();
}

/** Focuses the parent's own button, outside every nested popup and trigger. */
async function focusInsideParent() {
	(page.getByRole("button", { name: "Inside parent" }).element() as HTMLElement).focus();
	await settle();
}

describe("Popover nested in a popover", () => {
	it("closes on Escape and on an outside press while a kept-mounted popover nested in it is closed", async () => {
		await render(PopoverNested, { childKeepMounted: true, outside: true });
		const trigger = page.getByRole("button", { name: "Parent" });

		await userEvent.click(trigger);
		await expect.element(parent()).toBeVisible();
		expect(child().element()).not.toBeVisible();

		await userEvent.keyboard("{Escape}");
		await expect.element(parent()).not.toBeInTheDocument();

		await userEvent.click(trigger);
		await expect.element(parent()).toBeVisible();

		await userEvent.click(page.getByRole("button", { name: "Outside" }));
		await expect.element(parent()).not.toBeInTheDocument();
	});

	it("closes on Escape once a nested popover closed after its portal unmounted while open", async () => {
		const screen = await render(PopoverNested, {
			parentDefaultOpen: true,
			childOpen: true,
		});
		await expect.element(child()).toBeVisible();

		// The nested popover's portal unmounts while it is open, and then the popover closes.
		await screen.rerender({ childOpen: true, childPortal: false });
		await screen.rerender({ childOpen: false, childPortal: false });

		await focusInsideParent();
		await userEvent.keyboard("{Escape}");

		await expect.element(parent()).not.toBeInTheDocument();
	});

	it("closes only an open kept-mounted nested popover on Escape from the parent, then the parent", async () => {
		await render(PopoverNested, { childKeepMounted: true });

		await userEvent.click(page.getByRole("button", { name: "Parent" }));
		await expect.element(parent()).toBeVisible();
		expect(child().element()).not.toBeVisible();

		await userEvent.click(page.getByRole("button", { name: "Child" }));
		await expect.element(child()).toBeVisible();
		// Focus leaving the child's trigger before it reaches the child's popup closes the child.
		await expect.element(child()).toHaveFocus();
		await focusInsideParent();
		expect(child().element()).toBeVisible();

		await userEvent.keyboard("{Escape}");
		await expect.element(child()).not.toBeVisible();
		expect(parent().element()).toBeVisible();

		await userEvent.keyboard("{Escape}");
		await expect.element(parent()).not.toBeInTheDocument();
	});

	describe("opened on hover", () => {
		it("closes on leave while a kept-mounted popover nested in it is closed", async () => {
			await render(PopoverNested, {
				parentHover: true,
				childKeepMounted: true,
			});

			await hoverParentOpen();
			expect(parent().element()).toBeVisible();
			// The nested popover stays mounted while closed.
			expect(child().element()).not.toBeVisible();

			dispatch(parentPositioner(), "mouseleave", {
				relatedTarget: document.body,
			});

			await expect.element(parent()).not.toBeInTheDocument();
		});

		it("stays open when the pointer leaves it for an open popover nested in it", async () => {
			await render(PopoverNested, { parentHover: true, childHover: true });

			await hoverParentOpen();
			const childTrigger = page.getByRole("button", { name: "Child" }).element();
			fakeHover(childTrigger);
			await expect.element(child()).toBeInTheDocument();
			expect(parent().element()).toBeVisible();

			const childPositioner = page.getByTestId("child-positioner").element();
			dispatch(childTrigger, "mouseleave", { relatedTarget: childPositioner });
			moveInto(parentPositioner(), childPositioner);
			await settle();

			expect(parent().element()).toBeVisible();
			expect(child().element()).toBeVisible();
		});
	});
});

describe("Popover holding the triggers of a nested menu", () => {
	it("stays open while pressing between the triggers of a nested menu", async () => {
		const handlePopoverOpenChange = vi.fn();
		await render(PopoverMenuTriggers, {
			onOpenChange: handlePopoverOpenChange,
		});
		const menuTrigger1 = page.getByRole("button", { name: "Menu 1" });
		const menuTrigger2 = page.getByRole("button", { name: "Menu 2" });

		await userEvent.click(menuTrigger1);
		await expect.element(page.getByRole("menuitem", { name: "Item 1" })).toBeInTheDocument();
		await expect.element(menuTrigger1).toHaveAttribute("aria-expanded", "true");

		// The open menu's backdrop covers the other trigger, so the press goes to it as the
		// original's does, unchecked for what lies on top.
		scriptedClick(menuTrigger2);
		await expect.element(page.getByRole("menuitem", { name: "Item 2" })).toBeInTheDocument();

		await expect.element(menuTrigger2).toHaveAttribute("aria-expanded", "true");
		await expect.element(menuTrigger1).toHaveAttribute("aria-expanded", "false");
		await expect.element(page.getByTestId("popover-popup")).toBeVisible();
		expect(handlePopoverOpenChange).not.toHaveBeenCalled();
	});

	it("closes on Escape after a nested menu that switched triggers has closed", async () => {
		await render(PopoverMenuTriggers);

		await userEvent.click(page.getByRole("button", { name: "Menu 1" }));
		await expect.element(page.getByRole("menuitem", { name: "Item 1" })).toBeInTheDocument();
		scriptedClick(page.getByRole("button", { name: "Menu 2" }));
		await expect.element(page.getByRole("menuitem", { name: "Item 2" })).toBeInTheDocument();

		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByTestId("menu-popup")).not.toBeInTheDocument();
		await expect.element(page.getByTestId("popover-popup")).toBeVisible();

		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByTestId("popover-popup")).not.toBeInTheDocument();
	});
});

// These pin what upstream does today, limits included, so that a change to it is a decision.
describe("Popover with a popup from another tree nested in it", () => {
	it("closes along with a hover-opened preview card in it on Escape from the popover", async () => {
		await render(PopoverNested, { inner: "preview-card" });

		await userEvent.click(page.getByRole("button", { name: "Parent" }));
		await expect.element(parent()).toBeVisible();
		await focusInsideParent();

		fakeHover(page.getByText("Card").element());
		await expect.element(page.getByTestId("card-popup")).toBeInTheDocument();
		// Focus stays in the popover, outside the preview card and its trigger.
		expect(page.getByRole("button", { name: "Inside parent" }).element()).toHaveFocus();

		await userEvent.keyboard("{Escape}");

		// The preview card is in another tree, so it doesn't keep the Escape from the popover.
		await expect.element(page.getByTestId("card-popup")).not.toBeInTheDocument();
		await expect.element(parent()).not.toBeInTheDocument();
	});

	it("closes when opened on hover and the pointer leaves it for a tooltip opened in it", async () => {
		await render(PopoverNested, { inner: "tooltip", parentHover: true });

		await hoverParentOpen();
		const tooltipTrigger = page.getByRole("button", { name: "Tooltip" }).element();
		fakeHover(tooltipTrigger);
		await expect.element(page.getByTestId("tooltip-popup")).toBeInTheDocument();
		expect(parent().element()).toBeVisible();

		const tooltipPopup = page.getByTestId("tooltip-popup").element();
		dispatch(tooltipTrigger, "mouseleave", { relatedTarget: tooltipPopup });
		moveInto(parentPositioner(), tooltipPopup);

		// A tooltip joins no tree, so its popup isn't part of the popover.
		await expect.element(parent()).not.toBeInTheDocument();
	});
});

// Focus left the popover's portal for the select's or menu's, so the popover's content left the tab
// order; it comes back when focus returns, also when the focused item was removed first.
describe("Popover with a select or menu nested in it, both in one container", () => {
	it.each([
		{ name: "Escape", key: "{Escape}" },
		{ name: "choosing an item", key: "{Enter}" },
	])("keeps the popover's content tabbable after the select closes with $name", async ({ key }) => {
		await render(PopoverSelectInDialog);
		(page.getByRole("button", { name: "Toggle" }).element() as HTMLElement).focus();
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByTestId("popover-popup")).toBeVisible();

		const selectTrigger = page.getByRole("combobox", { name: "Open nested" });
		(selectTrigger.element() as HTMLElement).focus();
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByRole("option", { name: "Item" })).toHaveFocus();

		await userEvent.keyboard(key);

		await expect.element(selectTrigger).toHaveAttribute("aria-expanded", "false");
		await expect.element(selectTrigger).toHaveFocus();
		await expect.element(selectTrigger).not.toHaveAttribute("tabindex", "-1");

		await userEvent.tab();

		await expect.element(page.getByTestId("focus-target")).toHaveFocus();
	});

	it.each([
		{ name: "Escape", key: "{Escape}" },
		{ name: "choosing an item", key: "{Enter}" },
	])(
		"keeps the popover's content tabbable after a nested menu closes with $name",
		async ({ key }) => {
			await render(PopoverSelectInDialog, { nested: "menu" });
			(page.getByRole("button", { name: "Toggle" }).element() as HTMLElement).focus();
			await userEvent.keyboard("{Enter}");
			await expect.element(page.getByTestId("popover-popup")).toBeVisible();

			const nestedTrigger = page.getByRole("button", { name: "Open nested" });
			(nestedTrigger.element() as HTMLElement).focus();
			await userEvent.keyboard("{Enter}");
			await expect.element(page.getByRole("menuitem", { name: "Item" })).toHaveFocus();

			await userEvent.keyboard(key);

			await expect.element(page.getByTestId("menu-popup")).not.toBeInTheDocument();
			await expect.element(nestedTrigger).toHaveFocus();
			await expect.element(nestedTrigger).not.toHaveAttribute("tabindex", "-1");

			await userEvent.tab();

			await expect.element(page.getByTestId("focus-target")).toHaveFocus();
		},
	);
});
