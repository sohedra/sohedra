// Popover.Portal on the terminal: the popup is drawn in a layer at the renderer's root while it is
// mounted, above the app, and kept there while closed with `keepMounted`.
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import { drawPopover } from "../../kit/kit-popover.js";
import Failing from "./fixtures/popover-failing.svelte";

describe("Popover.Portal", () => {
	it("draws the popup at the renderer's root while it is open", async () => {
		const popover = await drawPopover();
		await popover.click(10, 2);
		const layer = popover.setup.renderer.root.getChildren().at(-1);
		expect(layer?.getChildren()).toHaveLength(1);
		await popover.click(10, 2);
		expect(popover.setup.renderer.root.getChildren()).toHaveLength(1);
	});

	it("keeps the popup mounted, not drawn, while closed with `keepMounted`", async () => {
		const popover = await drawPopover({ keepMounted: true });
		expect(popover.setup.renderer.root.getChildren()).toHaveLength(2);
		expect(await popover.frame()).toBe("Off\n\n          Open\n\n\n\noutside");
	});

	it("gives an error of the shown popup to the boundary around the popover", async () => {
		const setup = await drawn(Failing, {}, 30, 4);
		await setup.renderOnce();
		expect(setup.captureCharFrame()).toContain("caught: content failed");
		expect(setup.captureCharFrame()).toContain("the rest");
	});
});
