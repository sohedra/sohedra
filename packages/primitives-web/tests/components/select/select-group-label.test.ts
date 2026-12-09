// Select.GroupLabel: hidden from the accessibility tree, the error outside a group, and the group's
// aria-labelledby as labels come, go, overlap and change their id.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";

import SelectGroupLabels from "./fixtures/select-group-labels.svelte";
import SelectLabelRender from "./fixtures/select-label-render.svelte";

const group = () => page.getByRole("group");

describe("Select.GroupLabel", () => {
	it("is hidden from the accessibility tree by default", async () => {
		await render(SelectGroupLabels, { labels: [{ text: "Fruits" }] });

		await expect.element(page.getByText("Fruits")).toHaveAttribute("aria-hidden", "true");
	});

	it("lets aria-hidden be overridden", async () => {
		await render(SelectGroupLabels, {
			labels: [{ text: "Fruits" }],
			labelProps: { "aria-hidden": undefined },
		});

		await expect.element(page.getByText("Fruits")).not.toHaveAttribute("aria-hidden");
	});

	it("throws a descriptive error when rendered outside Select.Group", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Select.GroupLabel)).rejects.toThrow(
				"Sohedra: <Select.GroupLabel> must be placed within <Select.Group>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("takes the group's aria-labelledby away when it unmounts", async () => {
		const screen = await render(SelectGroupLabels, {
			labels: [{ id: "group-label", text: "Fruits" }],
		});
		await expect.element(group()).toHaveAttribute("aria-labelledby", "group-label");

		await screen.rerender({ labels: [] });

		await expect.element(group()).not.toHaveAttribute("aria-labelledby");
		expect(page.getByText("Fruits").query()).toBe(null);
	});

	it("keeps a newer label's link when an older label unmounts after it came", async () => {
		const old = { id: "old-label", text: "Old" };
		const next = { id: "new-label", text: "New" };
		const screen = await render(SelectGroupLabels, { labels: [old] });
		await expect.element(group()).toHaveAttribute("aria-labelledby", "old-label");

		await screen.rerender({ labels: [old, next] });
		await expect.element(group()).toHaveAttribute("aria-labelledby", "new-label");

		await screen.rerender({ labels: [next] });
		await expect.element(group()).toHaveAttribute("aria-labelledby", "new-label");
	});

	it("follows an explicit id and goes back to the generated one", async () => {
		const screen = await render(SelectGroupLabels, { labels: [{ text: "Fruits" }] });
		const generatedId = page.getByText("Fruits").element().id;
		await expect.element(group()).toHaveAttribute("aria-labelledby", generatedId);

		await screen.rerender({ labelProps: { id: "custom-label" } });
		await expect.element(group()).toHaveAttribute("aria-labelledby", "custom-label");

		await screen.rerender({ labelProps: {} });
		await expect.element(group()).toHaveAttribute("aria-labelledby", generatedId);
	});

	it("links the group to a label that replaces another, and to none once it is gone", async () => {
		const screen = await render(SelectGroupLabels, {
			labels: [{ id: "first-label", text: "first-label" }],
		});
		await expect.element(group()).toHaveAttribute("aria-labelledby", "first-label");

		await screen.rerender({ labels: [{ id: "second-label", text: "second-label" }] });
		await expect.element(group()).toHaveAttribute("aria-labelledby", "second-label");

		await screen.rerender({ labels: [] });
		await expect.element(group()).not.toHaveAttribute("aria-labelledby");
	});

	describe("prop: render", () => {
		it("labels the group with the id of its render element", async () => {
			await render(SelectLabelRender, { part: "group-label", id: "custom" });

			await expect.element(page.getByText("Test group")).toHaveAttribute("id", "custom");
			await expect.element(group()).toHaveAttribute("aria-labelledby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			await render(SelectLabelRender, { part: "group-label", removeId: true });

			await expect.element(page.getByText("Test group")).not.toHaveAttribute("id");
			await expect.element(group()).not.toHaveAttribute("aria-labelledby");
		});
	});
});
