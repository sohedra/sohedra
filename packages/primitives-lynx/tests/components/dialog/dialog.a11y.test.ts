import { screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, cover, drawPhone } from "../../kit/kit-dialog.js";
import { stopsIn } from "../../kit/kit-screen.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

describe("Dialog for a screen reader", () => {
	it("is its trigger while it is closed, also with its popup kept mounted", async () => {
		await drawPhone({ keepMounted: true });
		expect(stopsIn(byId("page"))).toEqual(["Rename [button]", "Save [button]", " [field]"]);
		expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
	});

	it("reads its title first, as a heading, then its text and its buttons", async () => {
		await drawPhone({ defaultOpen: true });
		expect(stopsIn(byId("popup"))).toEqual([
			"Rename the file",
			"Others see it too.",
			" [field]",
			"Apply [button]",
			"Done [button]",
		]);
		expect(byId("title").attribute("accessibility-heading")).toBe(true);
		expect(byId("title").attribute("accessibility-traits")).toBe("header");
	});

	it("leaves out what covers the page", async () => {
		await drawPhone({ defaultOpen: true, hasBackdrop: false });
		expect(cover()!.attribute("accessibility-element")).toBe(false);
	});
});
