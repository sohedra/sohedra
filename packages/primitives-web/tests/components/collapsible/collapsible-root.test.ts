// Collapsible.Root: its trigger's ARIA links to the panel, disabled, onOpenChange and its cancel,
// controlled and uncontrolled open state, state callbacks, and Enter and Space on the trigger.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { CollapsibleRootChangeEventDetails } from "#lib/components/collapsible/index.js";

import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

const PANEL_CONTENT = "This is panel content";

describe("Collapsible.Root", () => {
	describe("ARIA attributes", () => {
		it("sets ARIA attributes", async () => {
			await render(CollapsibleDemo, {
				rootProps: { defaultOpen: true },
				panelProps: { "data-testid": "panel" },
			});

			const trigger = page.getByRole("button").element();
			const panel = page.getByTestId("panel").element();

			expect(trigger).toHaveAttribute("aria-expanded");
			expect(trigger).toHaveAttribute("aria-controls");
			expect(trigger.getAttribute("aria-controls")).toBe(panel.getAttribute("id"));
		});

		it("references manual panel id in trigger aria-controls", async () => {
			await render(CollapsibleDemo, {
				rootProps: { defaultOpen: true },
				panelProps: { id: "custom-panel-id", "data-testid": "panel" },
			});

			const trigger = page.getByRole("button").element();
			const panel = page.getByTestId("panel").element();

			expect(trigger).toHaveAttribute("aria-controls", "custom-panel-id");
			expect(panel).toHaveAttribute("id", "custom-panel-id");
		});

		it("unregisters and restores the generated panel id when the panel remounts", async () => {
			const screen = await render(CollapsibleDemo, {
				rootProps: { defaultOpen: true },
				panelProps: { "data-testid": "panel" },
				panelMounted: true,
			});
			const trigger = page.getByRole("button").element();

			await screen.rerender({ panelMounted: false });
			expect(trigger).not.toHaveAttribute("aria-controls");

			await screen.rerender({ panelMounted: true });
			expect(trigger).toHaveAttribute("aria-controls", page.getByTestId("panel").element().id);
		});
	});

	describe("collapsible status", () => {
		it("disabled status", async () => {
			await render(CollapsibleDemo, {
				rootProps: { disabled: true },
				panelProps: { "data-testid": "panel" },
			});

			const trigger = page.getByRole("button").element();

			expect(trigger).toHaveAttribute("data-disabled");
		});

		it("does not toggle or call onOpenChange when clicked while disabled", async () => {
			const handleOpenChange = vi.fn();

			await render(CollapsibleDemo, {
				rootProps: { disabled: true, onOpenChange: handleOpenChange },
				triggerText: "Trigger",
			});

			const trigger = page.getByRole("button", { name: "Trigger" }).element();

			// A disabled button takes no click: `force` skips the wait for it to be enabled.
			await userEvent.click(trigger, { force: true });

			expect(handleOpenChange).not.toHaveBeenCalled();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
		});
	});

	describe("SohedraChangeEventDetails", () => {
		it("calls onOpenChange with eventDetails", async () => {
			const handleOpenChange = vi.fn();

			await render(CollapsibleDemo, {
				rootProps: { onOpenChange: handleOpenChange },
				triggerText: "Toggle",
			});

			const trigger = page.getByRole("button", { name: "Toggle" }).element();
			await userEvent.click(trigger);

			expect(handleOpenChange.mock.calls.length).toBe(1);
			const [openArg, details] = handleOpenChange.mock.calls[0] as [
				boolean,
				CollapsibleRootChangeEventDetails,
			];
			expect(openArg).toBe(true);
			expect(details).not.toBe(undefined);
			expect(details.reason).toBe(REASONS.triggerPress);
			expect(details.event).toBeInstanceOf(MouseEvent);
			expect(details.isCanceled).toBe(false);
			expect(typeof details.cancel).toBe("function");
			expect(typeof details.allowPropagation).toBe("function");
		});

		it("eventDetails.cancel() prevents opening while uncontrolled", async () => {
			const handleOpenChange = vi.fn(
				(_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
					eventDetails.cancel();
				},
			);

			await render(CollapsibleDemo, {
				rootProps: { onOpenChange: handleOpenChange },
				triggerText: "Toggle",
			});

			const trigger = page.getByRole("button", { name: "Toggle" }).element();
			await userEvent.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
		});

		it("eventDetails.cancel() prevents closing while uncontrolled", async () => {
			const handleOpenChange = vi.fn(
				(_nextOpen: boolean, eventDetails: CollapsibleRootChangeEventDetails) => {
					eventDetails.cancel();
				},
			);

			await render(CollapsibleDemo, {
				rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
				triggerText: "Toggle",
			});

			const trigger = page.getByRole("button", { name: "Toggle" }).element();
			await userEvent.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).not.toBe(null);
		});
	});

	describe.skipIf(false)("open state", () => {
		it("controlled trigger presses request open and close state changes", async () => {
			await render(CollapsibleDemo, { mode: "bound", triggerText: "trigger" });

			const trigger = page.getByRole("button", { name: "trigger" }).element();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);

			await userEvent.click(trigger);

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).not.toBe(null);

			await userEvent.click(trigger);

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
		});

		it("does not change controlled open state without an external update", async () => {
			const handleOpenChange = vi.fn();

			await render(CollapsibleDemo, {
				mode: "fixed",
				rootProps: { onOpenChange: handleOpenChange },
				triggerText: "trigger",
			});

			const trigger = page.getByRole("button", { name: "trigger" }).element();

			await userEvent.click(trigger);

			expect(handleOpenChange).toHaveBeenCalledOnce();
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
		});

		it("controlled mode", async () => {
			await render(CollapsibleDemo, {
				mode: "external",
				triggerText: "trigger",
			});

			const externalTrigger = page.getByRole("button", { name: "toggle" }).element();
			const trigger = page.getByRole("button", { name: "trigger" }).element();

			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);

			await userEvent.click(externalTrigger);

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls");

			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).not.toBe(null);
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBeVisible();
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toHaveAttribute("data-open");
			expect(trigger).toHaveAttribute("data-panel-open");

			await userEvent.click(externalTrigger);

			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
		});

		it("uncontrolled mode", async () => {
			await render(CollapsibleDemo, { rootProps: { defaultOpen: false } });

			const trigger = page.getByRole("button").element();

			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);

			await userEvent.pointer({ keys: "[MouseLeft]", target: trigger });

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("aria-controls");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).not.toBe(null);
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBeVisible();
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toHaveAttribute("data-open");
			expect(trigger).toHaveAttribute("data-panel-open");

			await userEvent.pointer({ keys: "[MouseLeft]", target: trigger });

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(trigger).not.toHaveAttribute("aria-controls");
			expect(trigger).not.toHaveAttribute("data-panel-open");
			expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
		});
	});

	describe("state callbacks", () => {
		it("passes state to className and style callbacks", async () => {
			type State = { open: boolean };
			await render(CollapsibleDemo, {
				rootProps: {
					"data-testid": "root",
					class: (state: State) => (state.open ? "root-open" : "root-closed"),
					style: (state: State) => `opacity: ${state.open ? 1 : 0.5}`,
				},
				triggerProps: {
					class: (state: State) => (state.open ? "trigger-open" : "trigger-closed"),
					style: (state: State) => `opacity: ${state.open ? 1 : 0.5}`,
				},
				panelProps: {
					keepMounted: true,
					"data-testid": "panel",
					class: (state: State) => (state.open ? "panel-open" : "panel-closed"),
					style: (state: State) => `opacity: ${state.open ? 1 : 0.5}`,
				},
				triggerText: "Trigger",
			});

			const root = page.getByTestId("root").element();
			const trigger = page.getByRole("button", { name: "Trigger" }).element();
			const panel = page.getByTestId("panel").element();

			expect(root).toHaveClass("root-closed");
			expect(root).toHaveStyle({ opacity: "0.5" });
			expect(trigger).toHaveClass("trigger-closed");
			expect(trigger).toHaveStyle({ opacity: "0.5" });
			expect(panel).toHaveClass("panel-closed");
			expect(panel).toHaveStyle({ opacity: "0.5" });

			await userEvent.click(trigger);

			expect(root).toHaveClass("root-open");
			expect(root).toHaveStyle({ opacity: "1" });
			expect(trigger).toHaveClass("trigger-open");
			expect(trigger).toHaveStyle({ opacity: "1" });
			expect(panel).toHaveClass("panel-open");
			expect(panel).toHaveStyle({ opacity: "1" });
		});
	});

	describe.skipIf(false)("keyboard interactions", () => {
		it.each([{ key: "Enter" }, { key: "Space" }])(
			"key: $key does not toggle or call onOpenChange when disabled",
			async ({ key }) => {
				const handleOpenChange = vi.fn();

				await render(CollapsibleDemo, {
					rootProps: { disabled: true, onOpenChange: handleOpenChange },
					triggerText: "Trigger",
				});

				const trigger = page.getByRole("button").element();

				await userEvent.keyboard("[Tab]");
				expect(trigger).not.toHaveFocus();

				await userEvent.keyboard(`[${key}]`);

				expect(handleOpenChange).not.toHaveBeenCalled();
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
			},
		);

		it.each([{ key: "Enter" }, { key: "Space" }])(
			"key: $key should toggle the Collapsible",
			async ({ key }) => {
				await render(CollapsibleDemo, {
					rootProps: { defaultOpen: false },
					triggerText: "Trigger",
				});

				const trigger = page.getByRole("button").element();

				expect(trigger).not.toHaveAttribute("aria-controls");
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);

				await userEvent.keyboard("[Tab]");
				expect(trigger).toHaveFocus();
				await userEvent.keyboard(`[${key}]`);

				expect(trigger).toHaveAttribute("aria-controls");
				expect(trigger).toHaveAttribute("aria-expanded", "true");
				expect(trigger).toHaveAttribute("data-panel-open");
				expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBeVisible();
				expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toHaveAttribute("data-open");

				await userEvent.keyboard(`[${key}]`);

				expect(trigger).not.toHaveAttribute("aria-controls");
				expect(trigger).toHaveAttribute("aria-expanded", "false");
				expect(trigger).not.toHaveAttribute("data-panel-open");
				expect(page.getByText(PANEL_CONTENT, { exact: true }).query()).toBe(null);
			},
		);
	});
});
