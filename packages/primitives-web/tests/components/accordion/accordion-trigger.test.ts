// Accordion.Trigger: disabled, in and out of the tab order, and the data attributes it renders.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { Accordion } from "#lib/components/accordion/index.js";

import AccordionDemo from "./fixtures/accordion-demo.svelte";
import AccordionTriggerRender from "./fixtures/accordion-trigger-render.svelte";

describe("Accordion.Trigger", () => {
	it("renders the disabled attribute when disabled", async () => {
		await render(AccordionDemo, {
			items: [{ itemProps: { disabled: true }, trigger: "Trigger", panel: "Panel" }],
		});

		const trigger = page.getByRole("button", { name: "Trigger" }).element();
		expect(trigger).toBeDisabled();
		expect(trigger).not.toHaveAttribute("aria-disabled");
	});

	it("removes a disabled non-native trigger from the tab order", async () => {
		await render(AccordionDemo, {
			items: [{ itemProps: { disabled: true }, trigger: "Trigger", panel: false, span: true }],
		});

		const trigger = page.getByRole("button", { name: "Trigger" }).element();
		expect(trigger).toHaveAttribute("aria-disabled", "true");
		expect(trigger).toHaveAttribute("tabindex", "-1");
		expect(trigger).not.toHaveAttribute("disabled");

		await userEvent.keyboard("[Tab]");
		expect(trigger).not.toHaveFocus();
	});

	it("keeps a non-native trigger tabbable", async () => {
		await render(AccordionDemo, {
			items: [{ trigger: "Trigger", panel: "Panel", span: true }],
		});

		const trigger = page.getByRole("button", { name: "Trigger" }).element();
		expect(trigger).toHaveAttribute("tabindex", "0");
	});

	it("does not render the root value as data-value", async () => {
		await render(AccordionDemo, {
			mode: "prop",
			value: ["a", "b"],
			rootProps: { multiple: true },
			items: [
				{ itemProps: { value: "a" }, trigger: "header a", panel: "panel a" },
				{ itemProps: { value: "b" }, trigger: "header b", panel: "panel b" },
			],
		});

		const triggers = page.getByRole("button").elements();
		expect(triggers[0]).not.toHaveAttribute("data-value");
		expect(triggers[1]).not.toHaveAttribute("data-value");
	});

	it("renders data-index on every trigger including the first", async () => {
		await render(AccordionDemo, {
			items: [
				{ trigger: "first", panel: false },
				{ trigger: "second", panel: false },
			],
		});

		const triggers = page.getByRole("button").elements();
		expect(triggers[0]).toHaveAttribute("data-index", "0");
		expect(triggers[1]).toHaveAttribute("data-index", "1");
	});

	it("keeps data-panel-open instead of data-open", async () => {
		await render(AccordionDemo, {
			mode: "prop",
			value: ["a"],
			items: [{ itemProps: { value: "a" }, trigger: "header a", panel: "panel a" }],
		});

		const trigger = page.getByRole("button", { name: "header a" }).element();
		expect(trigger).toHaveAttribute("data-panel-open");
		expect(trigger).not.toHaveAttribute("data-open");
	});

	it("renders data-disabled and passes disabled in its state when only it is disabled", async () => {
		let seen: boolean | undefined;
		await render(AccordionDemo, {
			items: [
				{
					triggerProps: {
						disabled: true,
						class: (state: Accordion.Trigger.State) => {
							seen = state.disabled;
							return undefined;
						},
					},
				},
			],
		});
		const trigger = page.getByRole("button", { name: "Trigger 1" });
		await expect.element(trigger).toBeDisabled();
		await expect.element(trigger).toHaveAttribute("data-disabled");
		expect(seen).toBe(true);
	});

	describe("prop: render", () => {
		it("labels the panel with the id of its render element", async () => {
			await render(AccordionTriggerRender, { id: "custom" });

			await expect
				.element(page.getByRole("button", { name: "Trigger" }))
				.toHaveAttribute("id", "custom");
			await expect.element(page.getByText("Panel")).toHaveAttribute("aria-labelledby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			await render(AccordionTriggerRender, { removeId: true });

			await expect.element(page.getByRole("button", { name: "Trigger" })).not.toHaveAttribute("id");
			await expect.element(page.getByText("Panel")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
