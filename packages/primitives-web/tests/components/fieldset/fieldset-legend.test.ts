// Fieldset.Legend: its id, the fieldset's aria-labelledby as the legend mounts, changes its id and goes,
// its disabled state, and the error outside a root.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import FieldsetLegend from "#lib/components/fieldset/fieldset-legend.svelte";

import FieldsetDemo from "./fixtures/fieldset-demo.svelte";
import FieldsetLegendRender from "./fixtures/fieldset-legend-render.svelte";

describe("Fieldset.Legend", () => {
	it("names the fieldset through aria-labelledby with its generated id", async () => {
		const screen = await render(FieldsetDemo);

		const legend = screen.getByText("Legend");
		await expect.element(legend).toBeInTheDocument();
		const id = legend.element().id;
		expect(id).not.toBe("");
		await expect.element(screen.getByRole("group")).toHaveAttribute("aria-labelledby", id);
	});

	it("names the fieldset with its own id when it is given one", async () => {
		const screen = await render(FieldsetDemo, { legend: { id: "legend-id" } });

		await expect.element(screen.getByRole("group")).toHaveAttribute("aria-labelledby", "legend-id");
	});

	it("leaves a fieldset rendered without a legend unnamed", async () => {
		const screen = await render(FieldsetDemo, { legend: false });

		await expect.element(screen.getByRole("group")).not.toHaveAttribute("aria-labelledby");
	});

	it("shows data-disabled while the fieldset is disabled", async () => {
		const screen = await render(FieldsetDemo, { root: { disabled: true } });

		await expect.element(screen.getByText("Legend")).toHaveAttribute("data-disabled");
	});

	it("follows a changed id, and leaves the fieldset unnamed once it is gone", async () => {
		const screen = await render(FieldsetDemo, { legend: { id: "legend-a" } });
		const group = screen.getByRole("group");

		await expect.element(group).toHaveAttribute("aria-labelledby", "legend-a");
		await screen.rerender({ legend: { id: "legend-b" } });
		await expect.element(group).toHaveAttribute("aria-labelledby", "legend-b");
		await screen.rerender({ legend: false });
		await expect.element(group).not.toHaveAttribute("aria-labelledby");
	});

	it("names the fieldset again when it mounts again", async () => {
		const screen = await render(FieldsetDemo, { legend: { id: "legend-a" } });
		const group = screen.getByRole("group");

		await screen.rerender({ legend: false });
		await expect.element(group).not.toHaveAttribute("aria-labelledby");
		await screen.rerender({ legend: { id: "legend-b" } });
		await expect.element(group).toHaveAttribute("aria-labelledby", "legend-b");
	});

	it("throws a descriptive error when rendered outside Fieldset.Root", async () => {
		// Svelte's dev build appends the component stack to the message.
		await expect(render(FieldsetLegend)).rejects.toThrow(
			"Sohedra: <Fieldset.Legend> must be placed within <Fieldset.Root>.",
		);
	});

	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the fieldset is labelled by when it is %s",
			async (id) => {
				const screen = await render(FieldsetDemo, { legend: { id } });

				const legendId = screen.getByText("Legend").element().id;
				expect(legendId).not.toBe("");
				await expect
					.element(screen.getByRole("group"))
					.toHaveAttribute("aria-labelledby", legendId);
			},
		);
	});

	describe("prop: render", () => {
		it("labels the fieldset with the id of its render element", async () => {
			const screen = await render(FieldsetLegendRender, { id: "custom" });

			await expect.element(screen.getByText("Legend")).toHaveAttribute("id", "custom");
			await expect.element(screen.getByRole("group")).toHaveAttribute("aria-labelledby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			const screen = await render(FieldsetLegendRender, { removeId: true });

			await expect.element(screen.getByText("Legend")).not.toHaveAttribute("id");
			await expect.element(screen.getByRole("group")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
