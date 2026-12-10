// Collapsible.Trigger: outside a root, disabled by its root or by itself, out of the tab order
// as a disabled non-native button, and its id.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Collapsible } from "#lib/components/collapsible/index.js";

import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";
import CollapsibleSpanTrigger from "./fixtures/collapsible-span-trigger.svelte";

describe("Collapsible.Trigger", () => {
	it("throws when rendered outside a Collapsible.Root", async () => {
		await expect(render(Collapsible.Trigger)).rejects.toThrow(
			"Sohedra: <Collapsible.Trigger> must be placed within <Collapsible.Root>.",
		);
	});

	it("renders the disabled attribute when disabled", async () => {
		await render(CollapsibleDemo, {
			rootProps: { disabled: true },
			triggerText: "Trigger",
			panelMounted: false,
		});

		const trigger = page.getByRole("button", { name: "Trigger" }).element();
		expect(trigger).toBeDisabled();
		expect(trigger).not.toHaveAttribute("aria-disabled");
	});

	it("removes a disabled non-native trigger from the tab order", async () => {
		await render(CollapsibleSpanTrigger);

		const trigger = page.getByRole("button", { name: "Trigger" }).element();
		expect(trigger).toHaveAttribute("aria-disabled", "true");
		expect(trigger).toHaveAttribute("tabindex", "-1");
		expect(trigger).not.toHaveAttribute("disabled");

		await userEvent.keyboard("[Tab]");
		expect(trigger).not.toHaveFocus();
	});

	it("forwards the id prop", async () => {
		await render(CollapsibleDemo, {
			triggerProps: { id: "custom-trigger-id" },
			triggerText: "Trigger",
			panelMounted: false,
		});

		expect(page.getByRole("button", { name: "Trigger" }).element()).toHaveAttribute(
			"id",
			"custom-trigger-id",
		);
	});

	it("renders data-disabled and passes disabled in its state when only it is disabled", async () => {
		let seen: boolean | undefined;
		await render(CollapsibleDemo, {
			triggerText: "Trigger",
			triggerProps: {
				disabled: true,
				class: (state: Collapsible.Trigger.State) => {
					seen = state.disabled;
					return undefined;
				},
			},
		});
		const trigger = page.getByRole("button", { name: "Trigger" });
		await expect.element(trigger).toBeDisabled();
		await expect.element(trigger).toHaveAttribute("data-disabled");
		expect(seen).toBe(true);
	});

	it("stays disabled while the root is, even with its own disabled set to false", async () => {
		const onOpenChange = vi.fn();
		await render(CollapsibleDemo, {
			rootProps: { disabled: true, onOpenChange },
			triggerProps: { disabled: false },
			triggerText: "Trigger",
		});
		const trigger = page.getByRole("button", { name: "Trigger" });
		await expect.element(trigger).toBeDisabled();
		await expect.element(trigger).toHaveAttribute("data-disabled");

		// `force`: a disabled button takes no real click otherwise.
		await userEvent.click(trigger, { force: true });

		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("follows the root's disabled when it sets none", async () => {
		await render(CollapsibleDemo, { rootProps: { disabled: true }, triggerText: "Trigger" });
		await expect
			.element(page.getByRole("button", { name: "Trigger" }))
			.toHaveAttribute("data-disabled");
	});
});
