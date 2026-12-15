// Popover.Popup on Lynx: passes its state to its children.
import { render } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Popup", () => {
	it("passes its state to its children", async () => {
		const { lynx } = await render(PopoverParts);
		await openOuter(lynx);
		expect(byId("popup-state").textContent).toBe("open");
	});
});
