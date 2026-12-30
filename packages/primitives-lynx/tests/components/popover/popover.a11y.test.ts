import { screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, drawPhone, tap } from "../../kit/kit-popover.js";
import { stopsIn } from "../../kit/kit-screen.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

describe("Popover for a screen reader", () => {
	it("is a button while it is closed", async () => {
		await drawPhone();
		expect(stopsIn(byId("page"))).toEqual(["Share [button]", "Save [button]", " [field]"]);
		expect(screen.getByRole("button", { name: "Share" })).toBe(byId("trigger"));
	});

	it("reads its title, which is a heading, what it is about, and its buttons", async () => {
		await drawPhone();
		await tap("trigger");
		expect(stopsIn(byId("popup"))).toEqual([
			"Share report.pdf",
			"Anyone with the link can read it.",
			"Copy link [button]",
			"Done [button]",
		]);
		expect(byId("title").attribute("accessibility-heading")).toBe(true);
		expect(byId("title").attribute("accessibility-traits")).toBe("header");
	});

	it("says that its buttons are off", async () => {
		await drawPhone({ defaultOpen: true, trigger: { disabled: true }, close: { disabled: true } });
		expect(stopsIn(byId("page"))).toContain("Share [button,disabled]");
		expect(stopsIn(byId("popup"))).toContain("Done [button,disabled]");
	});

	it("leaves out what covers the page below a modal one", async () => {
		await drawPhone({ defaultOpen: true, modal: true });
		const [cover] = byId("portal").children;
		expect(cover!.attribute("accessibility-element")).toBe(false);
	});
});
