// Popover.Portal on Lynx: a kept-mounted portal keeps its positioner after closing, hidden.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Portal", () => {
	it("keeps its positioner after closing with keepMounted, hidden", async () => {
		const { lynx } = await render(PopoverParts, { props: { keepMounted: true } });
		await openOuter(lynx);
		await fireEvent.tap(byId("outside"));
		await vi.waitFor(() =>
			expect(byId("outer-positioner").getAttribute("style")).toMatch(/display: none$/),
		);
	});
});
