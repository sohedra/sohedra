// Accordion.Panel: the warning when hiddenUntilFound overrides keepMounted, the root's keepMounted
// and hiddenUntilFound for every panel, and a closing panel kept visible while it transitions out.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { injectStyle } from "../../kit/kit-style.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

const PANEL_CONTENT = "This is panel content";

/** A stylesheet for this test, removed when it ends. */
function style(css: string) {
	injectStyle(css);
}

describe("Accordion.Panel", () => {
	it("warns when a panel enables hiddenUntilFound and disables keepMounted", async () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

		try {
			await render(AccordionDemo, {
				items: [
					{
						trigger: false,
						panel: PANEL_CONTENT,
						panelProps: { hiddenUntilFound: true, keepMounted: false },
					},
				],
			});

			expect(warnSpy).toHaveBeenCalledWith(
				"Sohedra: The `keepMounted={false}` prop on an `Accordion.Panel` is ignored when `hiddenUntilFound` is enabled on the panel or root, since the panel must remain mounted while closed.",
			);
			expect(page.getByText(PANEL_CONTENT, { exact: true }).element().getAttribute("hidden")).toBe(
				"until-found",
			);
		} finally {
			warnSpy.mockRestore();
		}
	});

	it("passes root keepMounted to closed panels", async () => {
		await render(AccordionDemo, {
			rootProps: { keepMounted: true },
			items: [{ itemProps: { value: 0 }, trigger: "Trigger", panel: PANEL_CONTENT }],
		});

		expect(page.getByText(PANEL_CONTENT, { exact: true }).element()).toHaveAttribute("hidden");
	});

	it("passes root hiddenUntilFound to closed panels and allows panel overrides", async () => {
		await render(AccordionDemo, {
			rootProps: { hiddenUntilFound: true, keepMounted: true },
			items: [
				{ itemProps: { value: 0 }, panel: PANEL_CONTENT },
				{
					itemProps: { value: 1 },
					panel: "Overridden panel",
					panelProps: { hiddenUntilFound: false, keepMounted: false },
				},
			],
		});

		expect(page.getByText(PANEL_CONTENT, { exact: true }).element().getAttribute("hidden")).toBe(
			"until-found",
		);
		expect(page.getByText("Overridden panel", { exact: true }).query()).toBe(null);
	});

	describe("CSS transitions", () => {
		it("keeps the closing panel visible until its exit transition completes when switching items", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			style(`
				.transition-test-panel {
					overflow: hidden;
					height: var(--accordion-panel-height);
					transition: height 300ms linear;
				}

				.transition-test-panel[data-starting-style],
				.transition-test-panel[data-ending-style] {
					height: 0;
				}
			`);

			const panelProps = (testId: string) => ({
				class: "transition-test-panel",
				"data-testid": testId,
				keepMounted: true,
			});
			await render(AccordionDemo, {
				rootProps: { defaultValue: [0], multiple: false },
				items: [
					{ itemProps: { value: 0 }, panel: "First panel", panelProps: panelProps("panel-1") },
					{ itemProps: { value: 1 }, panel: "Second panel", panelProps: panelProps("panel-2") },
				],
			});

			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();
			const panel1 = page.getByTestId("panel-1").element();
			const panel2 = page.getByTestId("panel-2").element();

			await vi.waitFor(() => {
				expect(panel1.style.getPropertyValue("--accordion-panel-height")).toBe("auto");
			});
			expect(panel1).toHaveAttribute("data-open");

			await userEvent.click(trigger2);

			// The closing panel's mid-transition state is transient, so capture it in one snapshot.
			await vi.waitFor(() => {
				expect({
					panel1EndingStyle: panel1.hasAttribute("data-ending-style"),
					panel1Hidden: panel1.hasAttribute("hidden"),
					panel1HeightInPx: panel1.style
						.getPropertyValue("--accordion-panel-height")
						.endsWith("px"),
					panel2Open: panel2.hasAttribute("data-open"),
				}).toEqual({
					panel1EndingStyle: true,
					panel1Hidden: false,
					panel1HeightInPx: true,
					panel2Open: true,
				});
			});

			await vi.waitFor(() => {
				expect(panel1).toHaveAttribute("hidden");
			});
			expect(panel2).not.toHaveAttribute("hidden");
		});
	});
});
