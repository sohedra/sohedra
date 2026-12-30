import { screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { stopsIn } from "../../kit/kit-screen.js";
import { byId, drawPhone, holdClock } from "../../kit/kit-toast.js";

holdClock();

describe("Toasts for a screen reader", () => {
	it("read each title, which is a heading, its text and its buttons, the newest first", async () => {
		const { add } = await drawPhone();
		await add("one", { title: "Archived", actionProps: { children: "Undo" } });
		await add("two", { title: "Sent", description: "To Ada" });
		expect(stopsIn(byId("viewport"))).toEqual([
			"Sent",
			"To Ada",
			"× [button]",
			"Archived",
			"Undo [button]",
			"× [button]",
		]);
		expect(byId("two title").attribute("accessibility-heading")).toBe(true);
	});

	it("leave out one past the limit", async () => {
		const { add } = await drawPhone({ limit: 1 });
		await add("one");
		await add("two");
		expect(screen.queryByText("one")).toBeNull();
		expect(screen.getByText("two")).toBeOnTheScreen();
	});
});
