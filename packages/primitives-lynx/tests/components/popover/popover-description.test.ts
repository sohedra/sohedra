// Popover.Description on Lynx: its view carries its id, which it registers with the popover.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Description", () => {
	it("registers the id on its view with the popover", async () => {
		await render(PopoverParts);
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		const description = screen.getByTestId("description");
		expect(description).toHaveTextContent("Text");
		expect(description.attribute("id")).toBe("description");
		expect(screen.getByTestId("ids")).toHaveTextContent(/\|description$/);
	});
});
