import type { LynxEvent } from "@sohedra/svelte-lynx";
import { describe, expect, it } from "vitest";

import type { SwitchRootChangeEventDetails } from "../../../src/index.js";
import { byId, classesOf, tap } from "../../kit/kit-screen.js";
import { drawDesktop, drawPhone, shown } from "../../kit/kit-switch.js";

const value = () => byId("value").text;

describe("A tap on a switch", () => {
	it("turns it on and off, and tells the app before its binding", async () => {
		const seen: unknown[] = [];
		const onCheckedChange = (next: boolean, { event }: SwitchRootChangeEventDetails) =>
			void seen.push([next, value(), (event as LynxEvent).type]);
		const { log } = await drawPhone({ checked: false, onCheckedChange });
		await tap("switch");
		expect([shown(), value()]).toEqual(["on", "true"]);
		await tap("label");
		expect([shown(), value()]).toEqual(["off", "false"]);
		expect(log).toEqual(["true none", "false none"]);
		expect(seen).toEqual([
			[true, "false", "tap"],
			[false, "true", "tap"],
		]);
	});

	it("starts from its default", async () => {
		await drawPhone({ defaultChecked: true });
		expect([shown(), value()]).toEqual(["on", "true"]);
		await tap("switch");
		expect([shown(), value()]).toEqual(["off", "false"]);
	});

	it("changes nothing when the app cancels it, or its binding doesn't take it", async () => {
		const { log, rerender } = await drawPhone({
			checked: false,
			onCheckedChange: (_next, details) => details.cancel(),
		});
		await tap("switch");
		expect([shown(), value()]).toEqual(["off", "false"]);
		await rerender({ onCheckedChange: undefined, declines: true });
		await tap("switch");
		expect([shown(), value(), log.length]).toEqual(["off", "false", 2]);
	});

	it.each([{ disabled: true }, { readOnly: true }, { field: { disabled: true } }])(
		"changes nothing with %o",
		async (props) => {
			const { log } = await drawPhone(props);
			await tap("switch");
			await tap("label");
			expect([shown(), log]).toEqual(["off", []]);
		},
	);
});

it("A switch follows the app, which hears of no change of its own", async () => {
	const { log, rerender } = await drawPhone({ checked: false });
	await rerender({ checked: true });
	expect([shown(), log]).toEqual(["on", []]);
});

describe("A switch for the app's styles and a screen reader", () => {
	it("says each of its states as a class, on its thumb too", async () => {
		const props = { checked: true, disabled: true, readOnly: true, required: true };
		const { rerender } = await drawPhone(props);
		const names = ["ui-checked", "ui-disabled", "ui-readonly", "ui-required"];
		for (const id of ["switch", "thumb"]) {
			expect(classesOf(id)).toEqual(expect.arrayContaining(names));
		}
		await rerender({ checked: false, disabled: false, readOnly: false, required: false });
		for (const id of ["switch", "thumb"]) {
			expect(classesOf(id)).toContain("ui-unchecked");
			expect(classesOf(id).filter((name) => names.includes(name))).toEqual([]);
		}
	});

	it.each([
		{ props: {}, says: "button" },
		{ props: { checked: true }, says: "button,selected" },
		{ props: { checked: true, disabled: true }, says: "button,selected,disabled" },
	])("is a switch that says $says with $props", async ({ props, says }) => {
		await drawPhone(props);
		expect(byId("switch").attribute("accessibility-role-description")).toBe("switch");
		expect(byId("switch").attribute("accessibility-traits")).toBe(says);
	});
});

describe("A switch's keys on a desktop", () => {
	it.each([" ", "Enter"])("turn it on once with %j, however long that is held", async (key) => {
		const { log, desktop } = await drawDesktop();
		await desktop.focus(byId("switch"));
		await desktop.press(key);
		await desktop.press(key, { repeat: true });
		expect([shown(), log]).toEqual(["on", ["true none"]]);
	});

	it("do nothing once the app's own handler stops them", async () => {
		const onkeydown = (event: { preventSohedraHandler(): void }) => event.preventSohedraHandler();
		const { log, desktop } = await drawDesktop({ onkeydown });
		await desktop.focus(byId("switch"));
		await desktop.press(" ");
		expect(log).toEqual([]);
	});

	it("reach it only while it isn't disabled", async () => {
		const { rerender } = await drawDesktop({ readOnly: true });
		expect(byId("switch").attribute("focusable")).toBe(true);
		await rerender({ disabled: true });
		expect(byId("switch").attribute("focusable")).toBe(false);
	});
});
