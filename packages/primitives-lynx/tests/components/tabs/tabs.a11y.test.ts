import { expect, it } from "vitest";

import { byId, stopsIn, tap } from "../../kit/kit-screen.js";
import { drawPhone } from "../../kit/kit-tabs.js";

it.each(["iOS", "Android"] as const)(
	"A screen reader on %s hears which tab is on or off, and the panel that shows",
	async (platform) => {
		await drawPhone({ panel: { keepMounted: true } }, platform);
		const before = ["home * [button,selected]", "news [button,disabled]", "mail [button]"];
		expect(stopsIn(byId("root"))).toEqual([...before, "help [button]", "About home"]);
		await tap("mail");
		const after = ["home [button]", "news [button,disabled]", "mail * [button,selected]"];
		expect(stopsIn(byId("root"))).toEqual([...after, "help [button]", "About mail"]);
	},
);

it("A tab has the app's id, or one of its own", async () => {
	const { rerender } = await drawPhone();
	const own = byId("home").attribute("id");
	expect(own).toMatch(/./);
	expect(byId("mail").attribute("id")).not.toBe(own);
	await rerender({ tabs: [{ name: "home" }], tab: { id: "start" } });
	expect(byId("home").attribute("id")).toBe("start");
});
