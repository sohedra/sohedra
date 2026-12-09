// Menu.GroupLabel: throws when rendered outside Menu.Group or Menu.RadioGroup; a11y attributes

import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";

import { nextFrame } from "../../kit/kit-frames.js";
import MenuGroupLabelRender from "./fixtures/menu-group-label-render.svelte";
import MenuItemsGroupLabelSwap from "./fixtures/menu-items-group-label-swap.svelte";
import MenuItemsGroupLabel from "./fixtures/menu-items-group-label.svelte";

describe("Menu.GroupLabel", () => {
	afterEach(async () => {
		await nextFrame();
	});

	it("throws when rendered outside Menu.Group or Menu.RadioGroup", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Menu.GroupLabel)).rejects.toThrow(
				"Sohedra: <Menu.GroupLabel> must be placed within <Menu.Group>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("a11y attributes", () => {
		it("is hidden from the accessibility tree by default", async () => {
			await render(MenuItemsGroupLabel);

			const groupLabel = page.getByText("Test group", { exact: true }).element();
			expect(groupLabel).toHaveAttribute("aria-hidden", "true");
		});

		it("allows overriding aria-hidden", async () => {
			await render(MenuItemsGroupLabel, {
				labelProps: { "aria-hidden": undefined },
			});

			const groupLabel = page.getByText("Test group", { exact: true }).element();
			expect(groupLabel).not.toHaveAttribute("aria-hidden");
		});

		it("should reference the generated id in Group's `aria-labelledby`", async () => {
			await render(MenuItemsGroupLabel);

			const group = page.getByRole("group").element();
			const groupLabel = page.getByText("Test group", { exact: true }).element();

			expect(group).toHaveAttribute("aria-labelledby", groupLabel.id);
		});

		it("should reference the provided id in Group's `aria-labelledby`", async () => {
			await render(MenuItemsGroupLabel, { labelProps: { id: "test-group" } });

			const group = page.getByRole("group").element();
			expect(group).toHaveAttribute("aria-labelledby", "test-group");
		});

		it("should reference the generated id in RadioGroup's `aria-labelledby`", async () => {
			await render(MenuItemsGroupLabel, { kind: "radio-group" });

			const radioGroup = page.getByRole("group").element();
			const groupLabel = page.getByText("Test group", { exact: true }).element();

			expect(radioGroup).toHaveAttribute("aria-labelledby", groupLabel.id);
		});

		it("should reference the provided id in RadioGroup's `aria-labelledby`", async () => {
			await render(MenuItemsGroupLabel, {
				kind: "radio-group",
				labelProps: { id: "test-group" },
			});

			const radioGroup = page.getByRole("group").element();
			expect(radioGroup).toHaveAttribute("aria-labelledby", "test-group");
		});

		it("should support GroupLabel when RadioGroup is rendered as Group", async () => {
			await render(MenuItemsGroupLabel, { kind: "group-as-radio-group" });

			const radioGroup = page.getByRole("group").element();
			const groupLabel = page.getByText("Test group", { exact: true }).element();

			expect(radioGroup).toHaveAttribute("aria-labelledby", groupLabel.id);
		});

		it("does not let an older label cleanup clear a newer label", async () => {
			const view = await render(MenuItemsGroupLabelSwap, { labels: "old" });

			const group = page.getByRole("group").element();
			expect(group).toHaveAttribute("aria-labelledby", "old-label");

			await view.rerender({ labels: "both" });
			expect(group).toHaveAttribute("aria-labelledby", "new-label");

			await view.rerender({ labels: "new" });
			expect(group).toHaveAttribute("aria-labelledby", "new-label");
		});
	});

	// Held for S9, which builds the rendered-id mechanism for every label part (owner question 42).
	describe("prop: render", () => {
		// oxlint-disable-next-line vitest/no-disabled-tests -- held for S9 (owner question 42)
		it.skip("labels the group with the id of its render element", async () => {
			await render(MenuGroupLabelRender, { id: "custom" });

			await expect.element(page.getByText("Test group")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("group")).toHaveAttribute("aria-labelledby", "custom");
		});

		// oxlint-disable-next-line vitest/no-disabled-tests -- held for S9 (owner question 42)
		it.skip("doesn't reference a missing id when the render element removes it", async () => {
			await render(MenuGroupLabelRender, { removeId: true });

			await expect.element(page.getByText("Test group")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("group")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
