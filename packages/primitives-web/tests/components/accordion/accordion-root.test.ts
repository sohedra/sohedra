// Accordion.Root: the ARIA links between triggers and panels, open state controlled and not,
// disabled, Enter and Space, onValueChange and onOpenChange with their cancel, and `multiple`.

import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

const PANEL_CONTENT_1 = "Panel contents 1";
const PANEL_CONTENT_2 = "Panel contents 2";

describe("Accordion.Root", () => {
	it("warns when hiddenUntilFound overrides keepMounted={false}", async () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

		try {
			await render(AccordionDemo, {
				rootProps: { hiddenUntilFound: true, keepMounted: false },
				items: [{ trigger: false, panel: "Panel" }],
			});

			expect(warnSpy).toHaveBeenCalledWith(
				"Sohedra: The `keepMounted={false}` prop on `Accordion.Root` is ignored when `hiddenUntilFound` is enabled, since panels must remain mounted while closed.",
			);
			expect(page.getByText("Panel", { exact: true }).element().getAttribute("hidden")).toBe(
				"until-found",
			);
		} finally {
			warnSpy.mockRestore();
		}
	});

	describe("ARIA attributes", () => {
		it("renders correct ARIA attributes", async () => {
			await render(AccordionDemo, {
				rootProps: { defaultValue: [0] },
				items: [{ itemProps: { value: 0 } }],
			});

			const trigger = page.getByRole("button").element();
			const panel = page.getByText(PANEL_CONTENT_1, { exact: true }).query() as HTMLElement;

			expect(trigger).toHaveAttribute("aria-controls");
			expect(panel.getAttribute("id")).toBe(trigger.getAttribute("aria-controls"));
			expect(panel).toHaveAttribute("role", "region");
			expect(trigger.getAttribute("id")).toBe(panel.getAttribute("aria-labelledby"));
		});

		it("references manual panel id in trigger aria-controls", async () => {
			await render(AccordionDemo, {
				rootProps: { defaultValue: [0] },
				items: [{ itemProps: { value: 0 }, panelProps: { id: "custom-panel-id" } }],
			});

			const trigger = page.getByRole("button").element();
			const panel = page.getByText(PANEL_CONTENT_1, { exact: true }).query() as HTMLElement;

			expect(trigger).toHaveAttribute("aria-controls", "custom-panel-id");
			expect(panel).toHaveAttribute("id", "custom-panel-id");
		});

		it("references manual trigger id in panel aria-labelledby", async () => {
			await render(AccordionDemo, {
				rootProps: { defaultValue: [0] },
				items: [{ itemProps: { value: 0 }, triggerProps: { id: "custom-trigger-id" } }],
			});

			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).element()).toHaveAttribute(
				"aria-labelledby",
				"custom-trigger-id",
			);
		});

		it("updates panel labeling when a manual trigger id is added or changed", async () => {
			const item = (id?: string) => [{ itemProps: { value: 0 }, triggerProps: { id } }];
			const screen = await render(AccordionDemo, {
				rootProps: { defaultValue: [0] },
				items: item(),
			});

			const trigger = page.getByRole("button", { name: "Trigger 1" }).element();
			const panel = page.getByText(PANEL_CONTENT_1, { exact: true }).element();

			expect(trigger).toHaveAttribute("id");
			expect(panel).toHaveAttribute("aria-labelledby", trigger.id);

			await screen.rerender({ items: item("custom-trigger-id-1") });

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("aria-labelledby", "custom-trigger-id-1");
			});
			expect(trigger).toHaveAttribute("id", "custom-trigger-id-1");

			await screen.rerender({ items: item("custom-trigger-id-2") });

			await vi.waitFor(() => {
				expect(panel).toHaveAttribute("aria-labelledby", "custom-trigger-id-2");
			});
			expect(trigger).toHaveAttribute("id", "custom-trigger-id-2");
		});

		it("restores panel labeling when a manual trigger id is removed", async () => {
			const item = (id?: string) => [{ itemProps: { value: 0 }, triggerProps: { id } }];
			const screen = await render(AccordionDemo, {
				rootProps: { defaultValue: [0] },
				items: item("custom-trigger-id"),
			});

			const trigger = page.getByRole("button", { name: "Trigger 1" }).element();
			const panel = page.getByText(PANEL_CONTENT_1, { exact: true }).element();

			expect(panel).toHaveAttribute("aria-labelledby", "custom-trigger-id");

			await screen.rerender({ items: item() });

			await vi.waitFor(() => {
				expect(panel.getAttribute("aria-labelledby")).toMatch(/^sohedra-/);
			});
			expect(trigger).toHaveAttribute("id", panel.getAttribute("aria-labelledby"));
		});

		it("unregisters generated part ids when the trigger or panel unmounts", async () => {
			const parts = (which: "both" | "trigger" | "panel") => [
				{
					itemProps: { value: 0 },
					trigger: which === "panel" ? (false as const) : undefined,
					panel: which === "trigger" ? (false as const) : undefined,
				},
			];
			const screen = await render(AccordionDemo, {
				rootProps: { defaultValue: [0] },
				items: parts("both"),
			});

			await screen.rerender({ items: parts("panel") });
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).element()).not.toHaveAttribute(
				"aria-labelledby",
			);

			await screen.rerender({ items: parts("both") });
			let trigger = page.getByRole("button", { name: "Trigger 1" }).element();
			let panel = page.getByText(PANEL_CONTENT_1, { exact: true }).element();
			expect(panel).toHaveAttribute("aria-labelledby", trigger.id);

			await screen.rerender({ items: parts("trigger") });
			expect(page.getByRole("button", { name: "Trigger 1" }).element()).not.toHaveAttribute(
				"aria-controls",
			);

			await screen.rerender({ items: parts("both") });
			trigger = page.getByRole("button", { name: "Trigger 1" }).element();
			panel = page.getByText(PANEL_CONTENT_1, { exact: true }).element();
			expect(trigger).toHaveAttribute("aria-controls", panel.id);
		});
	});

	describe("uncontrolled", () => {
		it("open state", async () => {
			await render(AccordionDemo, { items: [{}] });

			const trigger = page.getByRole("button").element();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);

			await userEvent.click(trigger);

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("data-panel-open");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBe(null);
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBeVisible();
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toHaveAttribute("data-open");

			await userEvent.click(trigger);

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
		});

		describe("prop: defaultValue", () => {
			it("custom item value", async () => {
				await render(AccordionDemo, {
					rootProps: { defaultValue: ["first"] },
					items: [{ itemProps: { value: "first" } }, { itemProps: { value: "second" } }],
				});

				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBe(null);
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBeVisible();
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toHaveAttribute(
					"data-open",
				);

				expect(page.getByText(PANEL_CONTENT_2, { exact: true }).query()).toBe(null);
			});
		});
	});

	describe("controlled", () => {
		it("open state", async () => {
			const screen = await render(AccordionDemo, {
				mode: "prop",
				value: [],
				items: [{ itemProps: { value: 0 } }],
			});

			const trigger = page.getByRole("button").element();

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);

			await screen.rerender({ value: [0] });

			expect(trigger).toHaveAttribute("aria-expanded", "true");
			expect(trigger).toHaveAttribute("data-panel-open");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBe(null);
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBeVisible();
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toHaveAttribute("data-open");

			await screen.rerender({ value: [] });

			expect(trigger).toHaveAttribute("aria-expanded", "false");
			expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
		});

		describe("prop: value", () => {
			it("custom item value", async () => {
				await render(AccordionDemo, {
					mode: "prop",
					value: ["one"],
					items: [{ itemProps: { value: "one" } }, { itemProps: { value: "second" } }],
				});

				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).not.toBe(null);
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBeVisible();
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toHaveAttribute(
					"data-open",
				);

				expect(page.getByText(PANEL_CONTENT_2, { exact: true }).query()).toBe(null);
			});
		});
	});

	describe("prop: disabled", () => {
		it("can disable the whole accordion", async () => {
			await render(AccordionDemo, {
				rootProps: { defaultValue: [0], disabled: true },
				items: [
					{ itemProps: { value: 0, "data-testid": "item1" } },
					{ itemProps: { value: 1, "data-testid": "item2" } },
				],
			});

			const item1 = page.getByTestId("item1").element();
			const panel1 = page.getByText(PANEL_CONTENT_1, { exact: true }).query();
			const [header1, header2] = page.getByRole("heading").elements() as [HTMLElement, HTMLElement];
			const [trigger1, trigger2] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
			];
			const item2 = page.getByTestId("item2").element();

			[item1, header1, trigger1, panel1, item2, header2, trigger2].forEach((element) => {
				expect(element).toHaveAttribute("data-disabled");
			});
		});

		it("can disable one accordion item", async () => {
			await render(AccordionDemo, {
				rootProps: { defaultValue: [0] },
				items: [
					{ itemProps: { value: 0, "data-testid": "item1", disabled: true } },
					{ itemProps: { value: 1, "data-testid": "item2" } },
				],
			});

			const item1 = page.getByTestId("item1").element();
			const panel1 = page.getByText(PANEL_CONTENT_1, { exact: true }).query();
			const [header1, header2] = page.getByRole("heading").elements() as [HTMLElement, HTMLElement];
			const [trigger1, trigger2] = page.getByRole("button").elements() as [
				HTMLElement,
				HTMLElement,
			];
			const item2 = page.getByTestId("item2").element();

			[item1, header1, trigger1, panel1].forEach((element) => {
				expect(element).toHaveAttribute("data-disabled");
			});
			[item2, header2, trigger2].forEach((element) => {
				expect(element).not.toHaveAttribute("data-disabled");
			});
		});

		it.each(["root", "item"] as const)(
			"does not toggle or fire callbacks when the %s is disabled",
			async (disabledPart) => {
				const onValueChange = vi.fn();
				const onOpenChange = vi.fn();

				await render(AccordionDemo, {
					rootProps: { disabled: disabledPart === "root", onValueChange },
					items: [
						{
							itemProps: { value: 0, disabled: disabledPart === "item", onOpenChange },
							triggerProps: { disabled: false },
						},
						{ itemProps: { value: 1, onOpenChange }, triggerProps: { disabled: false } },
					],
				});

				const [trigger1] = page.getByRole("button").elements() as [HTMLElement];

				// A disabled button takes no click: `force` skips the wait for it to be enabled.
				await userEvent.click(trigger1!, { force: true });
				trigger1!.focus();
				await userEvent.keyboard("[Space]");
				await userEvent.keyboard("[Enter]");

				expect(trigger1).toHaveAttribute("aria-expanded", "false");
				expect(page.getByText(PANEL_CONTENT_1, { exact: true }).query()).toBe(null);
				expect(onValueChange.mock.calls.length).toBe(0);
				expect(onOpenChange.mock.calls.length).toBe(0);
			},
		);
	});

	it("allows onmouseup to call preventSohedraHandler on the trigger", async () => {
		await render(AccordionDemo, {
			items: [
				{
					itemProps: { value: 0 },
					triggerProps: {
						onmouseup: (event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler(),
					},
				},
			],
		});

		const trigger = page.getByRole("button", { name: "Trigger 1" }).element();

		expect(() => dispatch(trigger, "mouseup")).not.toThrow();
	});
});
