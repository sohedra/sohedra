// Toolbar.Separator: perpendicular to its toolbar unless given an orientation, and outside a root.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Toolbar } from "#lib/components/toolbar/index.js";

import ToolbarFixture from "./fixtures/toolbar-demo.svelte";

describe("Toolbar.Separator", () => {
	it.each([
		["horizontal", "vertical"],
		["vertical", "horizontal"],
	] as const)(
		"uses a %s separator in a %s toolbar",
		async (separatorOrientation, toolbarOrientation) => {
			await render(ToolbarFixture, {
				root: { orientation: toolbarOrientation },
				items: [{ kind: "separator" }],
			});

			expect(page.getByRole("separator").element()).toHaveAttribute(
				"aria-orientation",
				separatorOrientation,
			);
		},
	);

	it("allows its orientation to be overridden", async () => {
		await render(ToolbarFixture, {
			root: { orientation: "horizontal" },
			items: [{ kind: "separator", props: { orientation: "horizontal" } }],
		});

		expect(page.getByRole("separator").element()).toHaveAttribute("aria-orientation", "horizontal");
	});

	it("throws a descriptive error when rendered outside Toolbar.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Toolbar.Separator)).rejects.toThrow(
				"Sohedra: <Toolbar.Separator> must be placed within <Toolbar.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
