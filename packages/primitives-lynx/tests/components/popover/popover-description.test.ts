// Popover.Description on Lynx: its view carries its id, which it registers with the popover.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Description", () => {
	it("registers the id on its view with the popover", async () => {
		await render(PopoverParts);
		await fireEvent.tap(byId("outer-trigger"));
		expect(byId("description").textContent).toBe("Text");
		expect(byId("ids").textContent).toMatch(/\|description$/);
	});
});
