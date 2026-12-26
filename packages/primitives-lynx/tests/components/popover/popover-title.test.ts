// Popover.Title on Lynx: its view carries its id, which it registers with the popover.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import PopoverParts from "./fixtures/popover-parts.svelte";

describe("Popover.Title", () => {
	it("registers the id on its view with the popover", async () => {
		await render(PopoverParts);
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		const title = screen.getByTestId("title");
		expect(title).toHaveTextContent("Title");
		expect(title.attribute("id")).toBe("title");
		expect(title.attribute("accessibility-heading")).toBe(true);
		expect(title.attribute("accessibility-traits")).toBe("header");
		expect(screen.getByTestId("ids")).toHaveTextContent(/^title\|/);
	});
});
