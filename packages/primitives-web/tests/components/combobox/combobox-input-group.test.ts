// Combobox.InputGroup: should not dismiss the popup when clicking inside the input group; focuses
// the input and opens when clicking input-group padding around chips; does not handle chip presses
// a second time when chips are nested inside the input group; focuses the input without opening…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/combobox/combobox-context.js";

import { dispatch } from "../../kit/kit-events.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import ComboboxInputGroupCombobox from "./fixtures/combobox-input-group-combobox.svelte";
import ComboboxPressTargets from "./fixtures/combobox-press-targets.svelte";

describe("Combobox.InputGroup", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("should not dismiss the popup when clicking inside the input group", async () => {
		await render(ComboboxInputGroupCombobox, { content: "trigger" });

		await userEvent.click(page.getByRole("button", { name: "Open" }).element());
		expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

		await userEvent.click(page.getByTestId("pad").element());
		expect(page.getByRole("listbox").query()).not.toBe(null);
	});

	it("focuses the input and opens when clicking input-group padding around chips", async () => {
		await render(ComboboxInputGroupCombobox, {
			content: "chips",
			rootProps: { multiple: true, defaultValue: ["a"] },
		});

		const group = page.getByTestId("group").element();
		const input = page.getByTestId("input").element();

		dispatch(group, "mousedown");

		expect(input).toHaveFocus();
		expect(page.getByRole("listbox").query()).not.toBe(null);
	});

	it("does not handle chip presses a second time when chips are nested inside the input group", async () => {
		const onOpenChange = vi.fn();

		await render(ComboboxInputGroupCombobox, {
			content: "chips",
			rootProps: { multiple: true, defaultValue: ["a"], onOpenChange },
		});

		dispatch(page.getByTestId("chip").element(), "mousedown");
		expect(onOpenChange).toHaveBeenCalledTimes(1);
	});

	it("focuses the input without opening when openOnInputClick is false", async () => {
		await render(ComboboxInputGroupCombobox, {
			content: "chips",
			rootProps: { multiple: true, openOnInputClick: false, defaultValue: ["a"] },
		});

		dispatch(page.getByTestId("group").element(), "mousedown");

		expect(page.getByTestId("input").element()).toHaveFocus();
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("does not focus or open when disabled by Field.Root", async () => {
		await render(ComboboxInputGroupCombobox, {
			content: "chips",
			field: { disabled: true },
			rootProps: { multiple: true, defaultValue: ["a"] },
		});

		dispatch(page.getByTestId("group").element(), "mousedown");

		expect(page.getByTestId("input").element()).not.toHaveFocus();
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("focuses the input and opens when readOnly", async () => {
		await render(ComboboxInputGroupCombobox, {
			content: "chips",
			rootProps: { multiple: true, readOnly: true, defaultValue: ["a"] },
		});

		dispatch(page.getByTestId("group").element(), "mousedown");

		expect(page.getByTestId("input").element()).toHaveFocus();
		expect(page.getByRole("listbox").query()).not.toBe(null);
	});

	it("has role prop", async () => {
		await render(ComboboxInputGroupCombobox, { content: "empty" });

		expect(page.getByRole("group").query()).not.toBe(null);
	});

	it("focuses the input and opens when pressing a non-interactive child inside a tabbable ancestor", async () => {
		await render(ComboboxPressTargets, {
			container: "group",
			content: "icon",
			tabbableAncestor: true,
		});
		const input = page.getByTestId("input");
		await expect.element(input).not.toHaveFocus();

		// A press without a release, as upstream's `[MouseLeft>]`.
		await userEvent.hover(page.getByTestId("icon"));
		await holdPointer();

		await expect.element(input).toHaveFocus();
		await expect.element(page.getByRole("listbox")).toBeInTheDocument();
	});

	// Svelte's events bubble through the DOM, so a portalled node never reaches the group's handler:
	// the case guards the behavior rather than a branch.
	it("does not focus the input when pressing content in a nested portal", async () => {
		await render(ComboboxPressTargets, { container: "group", content: "portal" });
		const input = page.getByTestId("input");
		await expect.element(input).not.toHaveFocus();

		await userEvent.click(page.getByTestId("portal"), { force: true });

		await expect.element(input).not.toHaveFocus();
		expect(page.getByRole("listbox").query()).toBe(null);
	});
});

describe("handleInputPress", () => {
	it("handles an event whose target is not an Element", async () => {
		await render(ComboboxInputGroupCombobox, { content: "trigger" });
		const focus = vi.spyOn(page.getByRole("combobox").element() as HTMLElement, "focus");
		const textNode = document.createTextNode("padding");
		page.getByTestId("group").element().append(textNode);

		// A press on a text node: no input produces one, so the event is dispatched.
		const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
		textNode.dispatchEvent(event);

		expect(event.target).toBe(textNode);
		expect(event.defaultPrevented).toBe(true);
		expect(focus).toHaveBeenCalledOnce();
	});
});
