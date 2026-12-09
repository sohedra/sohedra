// Combobox.GroupLabel: wires to group aria-labelledby; is hidden from the accessibility tree by
// default; allows overriding aria-hidden; uses provided id in aria-labelledby; does not let an
// older label cleanup clear a newer label; labels the group with the id of the render element; does…

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ComboboxGroupTree from "./fixtures/combobox-group-tree.svelte";
import ComboboxLabelRender from "./fixtures/combobox-label-render.svelte";

const LABEL = [{ key: "label", text: "Label" }];

const OLD = { key: "old", text: "Old", id: "old-label" };

const NEW = { key: "new", text: "New", id: "new-label" };

describe("Combobox.GroupLabel", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("a11y attributes", () => {
		it("wires to group aria-labelledby", async () => {
			await render(ComboboxGroupTree, { wrap: "popup", labels: LABEL });

			const group = page.getByRole("group").element();
			const label = page.getByText("Label", { exact: true }).element();
			expect(group).toHaveAttribute("aria-labelledby", label.id);
		});

		it("is hidden from the accessibility tree by default", async () => {
			await render(ComboboxGroupTree, { wrap: "popup", labels: LABEL });

			expect(page.getByText("Label", { exact: true }).element()).toHaveAttribute(
				"aria-hidden",
				"true",
			);
		});

		it("allows overriding aria-hidden", async () => {
			await render(ComboboxGroupTree, {
				wrap: "popup",
				labels: LABEL,
				labelProps: { "aria-hidden": undefined },
			});

			expect(page.getByText("Label", { exact: true }).element()).not.toHaveAttribute("aria-hidden");
		});

		it("uses provided id in aria-labelledby", async () => {
			await render(ComboboxGroupTree, {
				wrap: "popup",
				labels: [{ ...LABEL[0], id: "test-group" }],
			});

			const group = page.getByRole("group").element();
			expect(group).toHaveAttribute("aria-labelledby", "test-group");
		});

		it("does not let an older label cleanup clear a newer label", async () => {
			const view = await render(ComboboxGroupTree, { wrap: "root", labels: [OLD] });

			const group = page.getByRole("group").element();
			expect(group).toHaveAttribute("aria-labelledby", "old-label");

			await view.rerender({ labels: [OLD, NEW] });
			expect(group).toHaveAttribute("aria-labelledby", "new-label");

			await view.rerender({ labels: [NEW] });
			expect(group).toHaveAttribute("aria-labelledby", "new-label");
		});
	});

	describe("prop: render", () => {
		// oxlint-disable-next-line vitest/no-disabled-tests -- held for S9 (owner question 42)
		it.skip("labels the group with the id of the render element", async () => {
			await render(ComboboxLabelRender, { part: "group-label", id: "custom" });

			await expect.element(page.getByText("Test group")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("group")).toHaveAttribute("aria-labelledby", "custom");
		});

		// oxlint-disable-next-line vitest/no-disabled-tests -- held for S9 (owner question 42)
		it.skip("does not reference a missing id when the render element removes it", async () => {
			await render(ComboboxLabelRender, { part: "group-label", removeId: true });

			await expect.element(page.getByText("Test group")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("group")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
