// Fieldset.Legend: the fieldset's aria-labelledby as the legend mounts, changes and goes, and after
// hydration.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import FieldsetWithLegend from "./fixtures/fieldset-with-legend.svelte";

describe("Fieldset.Legend", () => {
	it("should set aria-labelledby on the fieldset automatically", async () => {
		await render(FieldsetWithLegend);

		const legend = page.getByTestId("legend");
		await expect.element(legend).toBeInTheDocument();
		const id = legend.element().id;
		expect(id).not.toBe("");
		await expect.element(page.getByRole("group")).toHaveAttribute("aria-labelledby", id);
	});

	it("should set aria-labelledby on the fieldset with custom id", async () => {
		await render(FieldsetWithLegend, { legendId: "legend-id" });

		await expect.element(page.getByRole("group")).toHaveAttribute("aria-labelledby", "legend-id");
	});

	it("reflects the disabled state", async () => {
		await render(FieldsetWithLegend, { disabled: true });

		await expect.element(page.getByTestId("legend")).toHaveAttribute("data-disabled");
	});

	it("updates and clears the legend association", async () => {
		const { rerender } = await render(FieldsetWithLegend, { legendId: "legend-a" });
		const group = page.getByRole("group");

		await expect.element(group).toHaveAttribute("aria-labelledby", "legend-a");
		await rerender({ legendId: "legend-b" });
		await expect.element(group).toHaveAttribute("aria-labelledby", "legend-b");
		await rerender({ legendId: "legend-b", showLegend: false });
		await expect.element(group).not.toHaveAttribute("aria-labelledby");
	});

	it("restores the legend association when the legend remounts", async () => {
		const { rerender } = await render(FieldsetWithLegend, { legendId: "legend-a" });
		const group = page.getByRole("group");

		await rerender({ legendId: "legend-a", showLegend: false });
		await expect.element(group).not.toHaveAttribute("aria-labelledby");
		await rerender({ legendId: "legend-b", showLegend: true });
		await expect.element(group).toHaveAttribute("aria-labelledby", "legend-b");
	});

	it("sets `aria-labelledby` after hydration without a custom legend id", async () => {
		const html = await renderOnServer(
			new URL("./fixtures/fieldset-with-legend.svelte", import.meta.url),
		);

		// The server HTML: the legend has its id, and the fieldset isn't labelled yet.
		const server = document.createElement("div");
		server.innerHTML = html;
		const serverLegendId = server.querySelector('[data-testid="legend"]')!.id;
		expect(serverLegendId).not.toBe("");
		expect(server.querySelector('[data-testid="fieldset"]')).not.toHaveAttribute("aria-labelledby");

		// `ssrHydration` throws if hydration logs a warning.
		const { before, after } = ssrHydration(FieldsetWithLegend, {}, html, (container) => {
			const legend = container.querySelector('[data-testid="legend"]')!;
			expect(legend.id).toBe(serverLegendId);
			expect(container.querySelector('[data-testid="fieldset"]')).toHaveAttribute(
				"aria-labelledby",
				serverLegendId,
			);
		});
		expect(after).toEqual(before);
	});
});
