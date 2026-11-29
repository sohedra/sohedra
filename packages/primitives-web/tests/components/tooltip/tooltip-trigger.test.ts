// Tooltip.Trigger: the id it renders.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import TooltipDemo from "./fixtures/tooltip-demo.svelte";

describe("Tooltip.Trigger", () => {
	describe("prop: id", () => {
		it("keeps its generated id when `id` is undefined", async () => {
			await render(TooltipDemo, { triggerProps: { id: undefined } });

			await expect.element(page.getByRole("button", { name: "Toggle" })).toHaveAttribute("id");
		});
	});
});
