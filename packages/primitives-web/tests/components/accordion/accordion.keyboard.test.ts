// Accordion.Trigger's keys: Enter and Space toggle an item on a native and a non-native trigger,
// and Space acts on keyup.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import AccordionDemo from "./fixtures/accordion-demo.svelte";

const PANEL_CONTENT_1 = "Panel contents 1";

describe("Accordion.Root", () => {
	describe("keyboard interactions", () => {
		it.each([
			{ triggerKind: "interactive", isNativeButton: true, key: "Enter" },
			{ triggerKind: "interactive", isNativeButton: true, key: "Space" },
			{ triggerKind: "non-interactive", isNativeButton: false, key: "Enter" },
			{ triggerKind: "non-interactive", isNativeButton: false, key: "Space" },
		])(
			"key: $key toggles the Accordion open state with $triggerKind triggers",
			async ({ isNativeButton, key }) => {
				await render(AccordionDemo, { items: [{ span: !isNativeButton }] });

				const trigger = page.getByRole("button").element();

				expect(trigger).toHaveAttribute("aria-expanded", "false");

				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);

				await userEvent.keyboard("[Tab]");
				expect(trigger).toHaveFocus();
				await userEvent.keyboard(`[${key}]`);

				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(trigger).toHaveAttribute("data-panel-open");
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBeVisible();
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toHaveAttribute(
					"data-open",
				);

				await userEvent.keyboard(`[${key}]`);

				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			},
		);
	});

	describe("keyboard activation timing", () => {
		it.each([
			{ triggerKind: "interactive", isNativeButton: true },
			{ triggerKind: "non-interactive", isNativeButton: false },
		])(
			"opens and closes on Space keyup when rendering $triggerKind triggers",
			async ({ isNativeButton }) => {
				const onOpenChange = vi.fn();

				await render(AccordionDemo, {
					items: [{ itemProps: { onOpenChange }, span: !isNativeButton }],
				});

				const trigger = page.getByRole("button").element();

				await userEvent.keyboard("[Tab]");
				expect(trigger).toHaveFocus();

				await userEvent.keyboard("[Space>]");
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBeInTheDocument();
				expect(onOpenChange).not.toHaveBeenCalled();

				await userEvent.keyboard("[/Space]");
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).element()).toBeInTheDocument();
				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());

				await userEvent.keyboard("[Space>]");
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).element()).toBeInTheDocument();
				expect(onOpenChange).toHaveBeenCalledTimes(1);

				await userEvent.keyboard("[/Space]");
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBeInTheDocument();
				expect(onOpenChange).toHaveBeenCalledTimes(2);
				expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
			},
		);
	});
});
