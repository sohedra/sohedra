import { describe, expect, it } from "vitest";

import { byId, drawPhone, tap } from "../../kit/kit-accordion.js";
import { stopsIn } from "../../kit/kit-screen.js";

describe("Accordion for a screen reader", () => {
	it("is a button for each item, and what is in the open one", async () => {
		await drawPhone({ keepMounted: true, items: { sizes: { disabled: true } } });
		await tap("shipping-trigger");
		expect(stopsIn(byId("accordion"))).toEqual([
			"About shipping [button]",
			"All of shipping.",
			"About returns [button]",
			"About sizes [button,disabled]",
		]);
	});

	it("has a heading for each item", async () => {
		await drawPhone();
		const header = byId("returns-header");
		expect(header.attribute("accessibility-heading")).toBe(true);
		expect(header.attribute("accessibility-traits")).toBe("header");
	});
});
