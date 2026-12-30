import type { LynxTouchEvent } from "@sohedra/svelte-lynx";
import { describe, expect, it, vi } from "vitest";

import type { CheckboxRootChangeEventDetails } from "../../../src/index.js";
import { drawDesktop, drawPhone, isOn, traits } from "../../kit/kit-checkbox.js";
import { byId, classesOf, tap } from "../../kit/kit-screen.js";

const value = () => byId("value").text;

describe("A tap on a checkbox", () => {
	it("ticks it and unticks it, and tells the app before its binding", async () => {
		const seen: unknown[] = [];
		const onCheckedChange = (next: boolean, details: CheckboxRootChangeEventDetails) =>
			void seen.push([next, value(), (details.event as LynxTouchEvent).type]);
		const { log } = await drawPhone({ checked: false, onCheckedChange });
		await tap("checkbox");
		expect([isOn(), value()]).toEqual([true, "true"]);
		await tap("checkbox");
		expect([isOn(), value()]).toEqual([false, "false"]);
		expect(log).toEqual(["true none", "false none"]);
		expect(seen).toEqual([
			[true, "false", "tap"],
			[false, "true", "tap"],
		]);
	});

	it("ticks it once from the words beside it", async () => {
		const { log } = await drawPhone();
		await tap("words");
		expect([isOn(), log]).toEqual([true, ["true none"]]);
	});

	it("starts from its default", async () => {
		const { log } = await drawPhone({ defaultChecked: true });
		expect([isOn(), value(), log]).toEqual([true, "true", []]);
		await tap("checkbox");
		expect(isOn()).toBe(false);
	});

	it("changes nothing when the app cancels it, or its binding doesn't take it", async () => {
		const { log, rerender } = await drawPhone({
			checked: false,
			onCheckedChange: (_next, details) => details.cancel(),
		});
		await tap("checkbox");
		expect([isOn(), value()]).toEqual([false, "false"]);
		await rerender({ onCheckedChange: undefined, declines: true });
		await tap("checkbox");
		expect([isOn(), value(), log]).toEqual([false, "false", ["true none", "true none"]]);
	});

	it.each([
		{ disabled: true },
		{ readOnly: true },
		{ field: { disabled: true } },
		{ disabled: true, checked: true },
	])("changes nothing with %o", async (props) => {
		const { log } = await drawPhone(props);
		const before = isOn();
		await tap("checkbox");
		await tap("words");
		expect([isOn(), log]).toEqual([before, []]);
	});
});

describe("A checkbox that the app holds", () => {
	it("follows the app, which hears of no change of its own", async () => {
		const { log, rerender } = await drawPhone({ checked: false });
		await rerender({ checked: true });
		expect([isOn(), log]).toEqual([true, []]);
	});
});

describe("A mixed checkbox", () => {
	it("stays mixed when it is tapped, while the app hears of a change each time", async () => {
		const { log } = await drawPhone({ indeterminate: true });
		await tap("checkbox");
		await tap("checkbox");
		expect(log).toEqual(["true none", "false none"]);
		expect(classesOf("checkbox")).toContain("ui-indeterminate");
		expect(byId("mark").text).toBe("-");
	});

	it("is neither on nor off, also while the value under it is on", async () => {
		const { rerender } = await drawPhone({ indeterminate: true, checked: true });
		expect(classesOf("checkbox").filter((name) => /ui-(un)?checked/.test(name))).toEqual([]);
		expect(classesOf("checkbox")).toContain("is-full");
		await rerender({ indeterminate: false });
		expect([isOn(), byId("mark").text]).toEqual([true, "x"]);
	});
});

describe("A checkbox for the app's styles and a screen reader", () => {
	it("says each of its states as a class, on its mark too", async () => {
		const props = { checked: true, disabled: true, readOnly: true, required: true };
		const { rerender } = await drawPhone(props);
		const names = ["ui-checked", "ui-disabled", "ui-readonly", "ui-required"];
		for (const id of ["checkbox", "mark"]) {
			expect(classesOf(id)).toEqual(expect.arrayContaining(names));
		}
		await rerender({ checked: false, disabled: false, readOnly: false, required: false });
		expect(classesOf("checkbox").filter((name) => names.includes(name))).toEqual([]);
	});

	it.each([
		{ props: {}, says: "button" },
		{ props: { checked: true }, says: "button,selected" },
		{ props: { checked: true, disabled: true }, says: "button,selected,disabled" },
		{ props: { disabled: true }, says: "button,disabled" },
		{ props: { checked: true, indeterminate: true }, says: "button" },
	])("says $says with $props", async ({ props, says }) => {
		await drawPhone({ ...props, "accessibility-label": "Terms" });
		expect(traits()).toBe(says);
		expect(byId("checkbox").attribute("accessibility-role-description")).toBe("checkbox");
		expect(byId("checkbox").attribute("accessibility-label")).toBe("Terms");
		expect(byId("checkbox").attribute("accessibility-element")).toBe(true);
	});

	it("takes the app's own words for what it is", async () => {
		await drawPhone({ "accessibility-role-description": "Kästchen" });
		expect(byId("checkbox").attribute("accessibility-role-description")).toBe("Kästchen");
	});
});

describe("A checkbox's keys on a desktop", () => {
	it("tick it with Space, once however long that is held", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.focus(byId("checkbox"));
		await desktop.press(" ");
		await desktop.press(" ", { repeat: true });
		expect([isOn(), log]).toEqual([true, ["true none"]]);
	});

	it("submit its form with Enter, once however long that is held, and leave it as it is", async () => {
		const { log, desktop } = await drawDesktop({ readOnly: true });
		await desktop.focus(byId("checkbox"));
		await desktop.press("Enter");
		await desktop.press("Enter", { repeat: true });
		expect(log).toEqual(['submit {"terms":false}']);
	});

	it("do nothing once the app's own handler stops them", async () => {
		const onkeydown = vi.fn((event: { preventSohedraHandler(): void }) =>
			event.preventSohedraHandler(),
		);
		const { log, desktop } = await drawDesktop({ onkeydown });
		await desktop.focus(byId("checkbox"));
		await desktop.press("Enter");
		await desktop.press(" ");
		expect([log, onkeydown.mock.calls.length]).toEqual([[], 2]);
	});

	it("reach it only while it is on, read-only or not", async () => {
		const { desktop, rerender } = await drawDesktop({ readOnly: true });
		await desktop.focus(byId("checkbox"));
		expect(desktop.focused).toBe("checkbox");
		await rerender({ disabled: true });
		expect(byId("checkbox").attribute("focusable")).toBe(false);
	});
});
