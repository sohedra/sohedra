// Popover.Title on Lynx: its view carries its id, which it registers with the popover.
import { fireEvent, render } from "@sohedra/lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-layout.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Title", () => {
	it("registers the id on its view with the popover", async () => {
		await render(PopoverParts);
		await fireEvent.tap(byId("outer-trigger"));
		expect(byId("title").textContent).toBe("Title");
		expect(byId("ids").textContent).toMatch(/^title\|/);
	});
});
