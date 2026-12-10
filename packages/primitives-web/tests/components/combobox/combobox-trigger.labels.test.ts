// Combobox.Trigger (labels): sets aria-required attribute when required (input inside popup); does
// not set aria-required attribute when the input is outside the popup; sets aria-readonly attribute
// when readOnly (input inside popup); does not set aria-readonly attribute when the input is…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ComboboxTree from "./fixtures/combobox-tree.svelte";

/** A Root with only a Trigger ("Open", `data-testid="trigger"`). */
const triggerOnly = { withInput: false, withTrigger: true, withPortal: false };

describe("Combobox.Trigger", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("aria attributes", () => {
		it("sets aria-required attribute when required (input inside popup)", async () => {
			await render(ComboboxTree, { ...triggerOnly, rootProps: { required: true } });

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("aria-required", "true");
		});

		it("does not set aria-required attribute when the input is outside the popup", async () => {
			await render(ComboboxTree, {
				withTrigger: true,
				withPortal: false,
				rootProps: { required: true },
			});

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).not.toHaveAttribute("aria-required");
		});

		it("sets aria-readonly attribute when readOnly (input inside popup)", async () => {
			await render(ComboboxTree, { ...triggerOnly, rootProps: { readOnly: true } });

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("role", "combobox");
			expect(trigger).toHaveAttribute("aria-readonly", "true");
		});

		it("does not set aria-readonly attribute when the input is outside the popup", async () => {
			await render(ComboboxTree, {
				withTrigger: true,
				withPortal: false,
				rootProps: { readOnly: true },
			});

			// Without the `combobox` role the trigger is a plain button, so `aria-readonly` wouldn't
			// apply to it. The input carries the state instead.
			const trigger = page.getByTestId("trigger").element();
			expect(trigger).not.toHaveAttribute("role");
			expect(trigger).not.toHaveAttribute("aria-readonly");
			expect(page.getByTestId("input").element()).toHaveAttribute("aria-readonly", "true");
		});

		it("sets all aria attributes on the input when closed", async () => {
			await render(ComboboxTree, { withInput: false, withTrigger: true, rendered: [] });

			const trigger = page.getByTestId("trigger").element();

			expect(trigger).toHaveAttribute("tabindex", "0");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
			expect(trigger).not.toHaveAttribute("aria-controls");
		});

		it("sets all aria attributes on the trigger when open", async () => {
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				rendered: [],
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			await vi.waitFor(() => page.getByRole("listbox").element());
			const popup = page.getByRole("dialog").element();

			expect(trigger).toHaveAttribute("tabindex", "0");
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
			expect(popup.id).not.toBe("");
			expect(trigger).toHaveAttribute("aria-controls", popup.id);
		});
	});
});
