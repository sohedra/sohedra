// Popover.Popup on Lynx: passes its state to its children.
import { render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Popup", () => {
	it("passes its state to its children", async () => {
		await render(PopoverParts);
		await openOuter();
		expect(screen.getByTestId("popup-state")).toHaveTextContent("open");
	});
});
