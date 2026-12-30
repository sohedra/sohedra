import { describe, expect, it } from "vitest";

import { byId, drawPhone, tap } from "../../kit/kit-collapsible.js";
import { stopsIn } from "../../kit/kit-screen.js";

describe("Collapsible for a screen reader", () => {
	it("is a button, and what is in its panel while that is open", async () => {
		await drawPhone({ panel: { keepMounted: true } });
		expect(stopsIn(byId("root"))).toEqual(["Details [button]"]);
		await tap("trigger");
		expect(stopsIn(byId("root"))).toEqual(["Details [button]", "It ships on Monday."]);
	});
});
