// Accordion.Root's value: onValueChange and onOpenChange with their cancel, one open item or
// several (`multiple`), and the values items report.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { AccordionRootChangeEventDetails } from "#lib/components/accordion/index.js";

import { dispatch } from "../../kit/kit-events.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

const PANEL_CONTENT_1 = "Panel contents 1";
const PANEL_CONTENT_2 = "Panel contents 2";

type Details = AccordionRootChangeEventDetails;

const TWO_ITEMS = [{ itemProps: { value: 0 } }, { itemProps: { value: 1 } }];

describe("Accordion.Root", () => {
	describe("SohedraChangeEventDetails", () => {
		const cancelOpening = (nextOpen: boolean, eventDetails: Details) => {
			if (nextOpen) {
				eventDetails.cancel();
			}
		};
		const cancel = (_value: unknown[], eventDetails: Details) => eventDetails.cancel();

		it("onOpenChange cancel() prevents opening while uncontrolled", async () => {
			const onValueChange = vi.fn();

			await render(AccordionDemo, {
				rootProps: { onValueChange },
				items: [{ itemProps: { value: 0, onOpenChange: cancelOpening } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(0);
		});

		it("onValueChange cancel() prevents opening while uncontrolled", async () => {
			const onValueChange = vi.fn(cancel);

			await render(AccordionDemo, {
				rootProps: { onValueChange },
				items: [{ itemProps: { value: 0 } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it("onValueChange cancel() prevents closing while uncontrolled", async () => {
			const onValueChange = vi.fn(cancel);

			await render(AccordionDemo, {
				rootProps: { defaultValue: [0], onValueChange },
				items: [{ itemProps: { value: 0 } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).element()).toHaveAttribute(
				"data-open",
			);
			expect(onValueChange).toHaveBeenCalledOnce();
			expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
		});

		it("onOpenChange cancel() prevents onValueChange while controlled", async () => {
			const onValueChange = vi.fn();

			await render(AccordionDemo, {
				mode: "fixed",
				value: [],
				rootProps: { onValueChange },
				items: [{ itemProps: { value: 0, onOpenChange: cancelOpening } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(0);
		});

		it("onValueChange cancel() prevents opening while controlled", async () => {
			const onValueChange = vi.fn(cancel);

			await render(AccordionDemo, {
				mode: "bound",
				value: [],
				rootProps: { onValueChange },
				items: [{ itemProps: { value: 0 } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it("onValueChange cancel() prevents opening while multiple", async () => {
			const onValueChange = vi.fn(cancel);

			await render(AccordionDemo, {
				rootProps: { multiple: true, onValueChange },
				items: [{ itemProps: { value: 0 } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it("onValueChange cancel() prevents closing while multiple", async () => {
			const onValueChange = vi.fn(cancel);

			await render(AccordionDemo, {
				rootProps: { defaultValue: [0], multiple: true, onValueChange },
				items: [{ itemProps: { value: 0 } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBe(null);
			expect(onValueChange.mock.calls.length).toBe(1);
		});

		it("keeps an array item value intact while multiple", async () => {
			const itemValue = ["section", "details"];
			const onValueChange = vi.fn();

			await render(AccordionDemo, {
				rootProps: { multiple: true, onValueChange },
				items: [{ itemProps: { value: itemValue } }],
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "click");

			expect(onValueChange.mock.calls[0]![0]).toEqual([itemValue]);
			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBe(null);
		});
	});

	describe("prop: multiple", () => {
		it("multiple items can be open when `multiple = true`", async () => {
			await render(AccordionDemo, {
				rootProps: { multiple: true },
				items: [{}, {}],
			});

			const [trigger1, trigger2] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
			];

			expect(trigger1).not.toHaveAttribute("data-panel-open");
			expect(trigger2).not.toHaveAttribute("data-panel-open");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(page.getByText(PANEL_CONTENT_2, { exact: true }).query()).toBe(null);

			await userEvent.click(trigger1);
			await userEvent.click(trigger2);

			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toHaveAttribute("data-open");
			expect(page.getByText(PANEL_CONTENT_2, { exact: true }).query()).toHaveAttribute("data-open");
			expect(trigger1).toHaveAttribute("data-panel-open");
			expect(trigger2).toHaveAttribute("data-panel-open");

			await userEvent.click(trigger1);

			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(page.getByText(PANEL_CONTENT_2, { exact: true }).element()).toHaveAttribute(
				"data-open",
			);
			expect(trigger1).not.toHaveAttribute("data-panel-open");
			expect(trigger2).toHaveAttribute("data-panel-open");
		});

		it("when false only one item can be open", async () => {
			await render(AccordionDemo, {
				rootProps: { multiple: false },
				items: [{}, {}],
			});

			const [trigger1, trigger2] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
			];

			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(page.getByText(PANEL_CONTENT_2, { exact: true }).query()).toBe(null);
			expect(trigger1).not.toHaveAttribute("data-panel-open");
			expect(trigger2).not.toHaveAttribute("data-panel-open");

			await userEvent.click(trigger1);

			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toHaveAttribute("data-open");
			expect(trigger1).toHaveAttribute("data-panel-open");

			await userEvent.click(trigger2);

			expect(page.getByText(PANEL_CONTENT_2, { exact: true }).query()).toHaveAttribute("data-open");
			expect(trigger2).toHaveAttribute("data-panel-open");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
			expect(trigger1).not.toHaveAttribute("data-panel-open");
		});
	});

	describe("prop: onValueChange", () => {
		it("default item value", async () => {
			const onValueChange = vi.fn();

			await render(AccordionDemo, {
				rootProps: { onValueChange, multiple: true },
				items: TWO_ITEMS.map((item, i) => ({ ...item, panel: String(i + 1) })),
			});

			const [trigger1, trigger2] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
			];

			expect(onValueChange.mock.calls.length).toBe(0);

			await userEvent.click(trigger1);

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toEqual([0]);
			expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
			expect(onValueChange.mock.lastCall?.[1].event.type).not.toBe("sohedra");

			trigger2.focus();
			await userEvent.keyboard("[Space]");

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.lastCall?.[0]).toEqual([0, 1]);
			expect(onValueChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
			expect(onValueChange.mock.lastCall?.[1].event.type).not.toBe("sohedra");
		});

		it("custom item value", async () => {
			const onValueChange = vi.fn();

			await render(AccordionDemo, {
				rootProps: { onValueChange, multiple: true },
				items: [{ itemProps: { value: "one" } }, { itemProps: { value: "two" } }],
			});

			const [trigger1, trigger2] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
			];

			expect(onValueChange.mock.calls.length).toBe(0);

			await userEvent.click(trigger2);

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]![0]).toEqual(["two"]);

			await userEvent.click(trigger1);

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1]![0]).toEqual(["two", "one"]);
		});

		it("`multiple` is false", async () => {
			const onValueChange = vi.fn();

			await render(AccordionDemo, {
				rootProps: { onValueChange, multiple: false },
				items: [{ itemProps: { value: "one" } }, { itemProps: { value: "two" } }],
			});

			const [trigger1, trigger2] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
			];

			expect(onValueChange.mock.calls.length).toBe(0);

			await userEvent.click(trigger1);

			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]![0]).toEqual(["one"]);

			await userEvent.click(trigger2);

			expect(onValueChange.mock.calls.length).toBe(2);
			expect(onValueChange.mock.calls[1]![0]).toEqual(["two"]);
		});
	});
});
