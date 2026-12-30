import type { LynxEvent } from "@sohedra/svelte-lynx";
import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, tap } from "../../kit/kit-screen.js";
import { active, drawDesktop, drawPhone, panels, type TabsPageProps } from "../../kit/kit-tabs.js";
import { holdTimers } from "../../kit/kit-time.js";
import TabsInFieldset from "./fixtures/tabs-in-fieldset.svelte";

holdTimers();

const value = () => byId("value").text;
const tabs = (...names: string[]) => names.map((name) => ({ name }));

describe("A press on a tab", () => {
	it("shows its panel, and tells the app before its binding", async () => {
		const seen: unknown[] = [];
		const { log } = await drawPhone({
			value: "home",
			onValueChange: (next, { event }) => {
				seen.push([next, value(), (event as LynxEvent).type]);
			},
		});
		expect([active(), panels()]).toEqual([["home"], ["home"]]);
		await tap("mail");
		expect([active(), panels(), value()]).toEqual([["mail"], ["mail"], '"mail"']);
		expect(log).toEqual(['"mail" none right']);
		expect(seen).toEqual([["mail", '"home"', "tap"]]);
	});

	it("does nothing on a tab that is off, or that is active already", async () => {
		const { log } = await drawPhone({ value: "home" });
		await tap("news");
		await tap("home");
		expect([active(), log]).toEqual([["home"], []]);
	});

	it("does nothing in a fieldset that is off, which leaves the active one", async () => {
		const log: string[] = [];
		const props = { log, isOff: true };
		const { rerender } = await render(TabsInFieldset, {
			systemInfo: { platform: "macOS" },
			props,
		});
		const desktop = startDesktop();
		await desktop.click(byId("mail"));
		for (const name of ["home", "mail"]) {
			expect(byId(name).attribute("focusable")).toBe(false);
			expect(classesOf(name)).toContain("ui-disabled");
		}
		expect([active(), panels(), log]).toEqual([["home"], ["home"], []]);
		await rerender({ isOff: false });
		await desktop.click(byId("mail"));
		expect([active(), panels(), log]).toEqual([["mail"], ["mail"], ["mail"]]);
	});

	it("is a mouse's main button on a desktop, no other", async () => {
		const { desktop, log } = await drawDesktop({ value: "home", list: { activateOnFocus: true } });
		await desktop.rightClick(byId("mail"));
		expect(log).toEqual([]);
		await desktop.click(byId("mail"));
		expect([active(), log]).toEqual([["mail"], ['"mail" none right']]);
	});

	it("changes nothing when the app cancels it, stops it, or its binding doesn't take it", async () => {
		const { log, rerender } = await drawPhone({
			value: "home",
			onValueChange: (_next, details) => details.cancel(),
		});
		await tap("mail");
		expect([active(), value()]).toEqual([["home"], '"home"']);
		await rerender({ onValueChange: undefined, declines: true });
		await tap("mail");
		expect([active(), panels(), log.length]).toEqual([["home"], ["home"], 2]);
		await rerender({ tab: { ontap: (event) => event.preventSohedraHandler() } });
		await tap("mail");
		expect(log).toHaveLength(2);
	});
});

describe("The value of tabs", () => {
	it("follows the app, which hears of no change of its own", async () => {
		const { log, rerender } = await drawPhone({ value: "home" });
		await rerender({ value: "help" });
		expect([active(), panels(), log]).toEqual([["help"], ["help"], []]);
	});

	it("starts from the app's default, also one that is off, without a word", async () => {
		for (const defaultValue of ["mail", "news"]) {
			const { log, unmount } = await drawPhone({ defaultValue });
			expect([active(), panels(), log]).toEqual([[defaultValue], [defaultValue], []]);
			await tap("help");
			expect([active(), log]).toEqual([["help"], ['"help" none right']]);
			unmount();
		}
	});

	it("is none of the tabs while it is null", async () => {
		const { log } = await drawPhone({ defaultValue: null });
		expect([active(), panels(), log]).toEqual([[], [], []]);
		await tap("home");
		expect([active(), log]).toEqual([["home"], ['"home" none none']]);
	});

	it("may be a number, or an object that the app holds", async () => {
		const inbox = { id: 7 };
		await drawPhone({
			defaultValue: inbox,
			tabs: [
				{ name: "home", value: 0 },
				{ name: "mail", value: inbox },
			],
		});
		expect(active()).toEqual(["mail"]);
		await tap("home");
		expect([active(), panels()]).toEqual([["home"], ["home"]]);
		await tap("mail");
		expect(active()).toEqual(["mail"]);
	});
});

describe("Tabs that choose by themselves", () => {
	it.each<{ what: string; props: TabsPageProps; to: string[]; says: string[] }>([
		{ what: "the first", props: {}, to: ["home"], says: ['"home" initial none'] },
		{
			what: "the first that isn't off",
			props: { tabs: [{ name: "home", disabled: true }, { name: "mail" }] },
			to: ["mail"],
			says: ['"mail" initial none'],
		},
		{
			what: "none while all are off",
			props: { tabs: [{ name: "home", disabled: true }] },
			to: [],
			says: ["null initial none"],
		},
		{
			what: "the first for a default that there is no tab for",
			props: { defaultValue: "gone" },
			to: ["home"],
			says: ['"home" missing none'],
		},
	])("start with $what", async ({ props, to, says }) => {
		const { log } = await drawPhone(props);
		expect([active(), panels(), log]).toEqual([to, to, says]);
	});

	it("go to the first that isn't off once the active one is turned off, or goes", async () => {
		const { log, rerender } = await drawPhone({ defaultValue: "mail" });
		await rerender({ tabs: [{ name: "home" }, { name: "mail", disabled: true }] });
		expect([active(), panels()]).toEqual([["home"], ["home"]]);
		await rerender({ tabs: tabs("mail", "help") });
		expect(active()).toEqual(["mail"]);
		await rerender({ tabs: [] });
		expect([active(), panels()]).toEqual([[], []]);
		expect(log).toEqual(['"home" disabled none', '"mail" missing none', "null missing none"]);
	});

	it("don't take a no for it", async () => {
		await drawPhone({ onValueChange: (_next, details) => details.cancel() });
		expect(active()).toEqual(["home"]);
	});

	it("leave the app its own value, whatever becomes of its tab", async () => {
		const { log, rerender } = await drawPhone({ value: "mail" });
		await rerender({ tabs: [{ name: "home" }, { name: "mail", disabled: true }] });
		expect(active()).toEqual(["mail"]);
		await rerender({ tabs: tabs("home") });
		expect([active(), panels(), log]).toEqual([[], [], []]);
	});

	it("take a new tab the app adds and chooses at once", async () => {
		const { rerender } = await drawPhone({ value: "home", tabs: tabs("home", "mail") });
		await rerender({ value: "more", tabs: tabs("home", "mail", "more") });
		expect([active(), panels()]).toEqual([["more"], ["more"]]);
	});
});
