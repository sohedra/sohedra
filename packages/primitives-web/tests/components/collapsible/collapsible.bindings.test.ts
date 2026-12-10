// What only Svelte has in Collapsible.Panel: find-in-page hiding again after a close, and an inline
// style another attachment sets surviving the panel's size variables.

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { injectStyle } from "../../kit/kit-style.js";
import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

describe("Collapsible.Panel", () => {
	it("is hidden until found again after it closes", async () => {
		await render(CollapsibleDemo, {
			panelProps: { hiddenUntilFound: true, "data-testid": "panel" },
			triggerText: "Trigger",
		});
		const panel = page.getByTestId("panel").element();
		expect(panel).toHaveAttribute("hidden", "until-found");

		await userEvent.click(page.getByRole("button", { name: "Trigger" }).element());
		expect(panel).not.toHaveAttribute("hidden");

		await userEvent.click(page.getByRole("button", { name: "Trigger" }).element());
		expect(panel).toHaveAttribute("hidden", "until-found");
	});

	it("keeps an inline property set by others when its size variables change", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		injectStyle(`
			.panel-transition { overflow: hidden; height: var(--collapsible-panel-height); transition: height 50ms linear; }
			.panel-transition[data-starting-style], .panel-transition[data-ending-style] { height: 0; }
		`);
		await render(CollapsibleDemo, {
			panelProps: { keepMounted: true, class: "panel-transition", "data-testid": "panel" },
			triggerText: "Trigger",
		});
		const panel = page.getByTestId("panel").element() as HTMLElement;
		panel.style.setProperty("--accent", "red");
		// Recorded: a loaded run can miss the 50 ms the open takes.
		const heights: string[] = [];
		const observer = new MutationObserver(() =>
			heights.push(panel.style.getPropertyValue("--collapsible-panel-height")),
		);
		observer.observe(panel, { attributes: true, attributeFilter: ["style"] });
		onTestFinished(() => observer.disconnect());

		await userEvent.click(page.getByRole("button", { name: "Trigger" }).element());
		// The size variables go to pixels while it opens, then back to auto.
		await vi.waitFor(() =>
			expect(panel.style.getPropertyValue("--collapsible-panel-height")).toBe("auto"),
		);
		expect(heights.some((height) => height.endsWith("px"))).toBe(true);

		expect(panel.style.getPropertyValue("--accent")).toBe("red");
	});
});
