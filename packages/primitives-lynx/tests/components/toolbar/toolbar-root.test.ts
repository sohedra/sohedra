import { describe, expect, it } from "vitest";

import { byId, classesOf, stopsIn, tap } from "../../kit/kit-screen.js";
import { drawPhone } from "../../kit/kit-toolbar.js";

const ITEMS = ["undo", "cut", "copy", "left", "right", "help"];
const off = () => ITEMS.filter((id) => classesOf(id).includes("ui-disabled"));
const pressed = () => ["left", "right"].filter((id) => classesOf(id).includes("ui-pressed"));

describe("A press in a toolbar", () => {
	it("is its button's, its link's or its toggle's", async () => {
		const { log } = await drawPhone();
		for (const id of ITEMS) {
			await tap(id);
		}
		expect([log, pressed()]).toEqual([["undo", "cut", "copy", "help"], ["right"]]);
	});

	it.each([
		{ props: { disabled: true }, isOff: ["undo", "cut", "copy", "left", "right"] },
		{ props: { group: { disabled: true } }, isOff: ["cut", "copy"] },
		{ props: { undo: { disabled: true } }, isOff: ["undo"] },
		{ props: { format: { disabled: true } }, isOff: ["left", "right"] },
		{ props: { sides: { disabled: true } }, isOff: ["left", "right"] },
	])("does nothing on what is off with $props, never a link", async ({ props, isOff }) => {
		const { log, rerender } = await drawPhone(props);
		expect(off()).toEqual(isOff);
		for (const id of isOff) {
			await tap(id);
		}
		expect([log, pressed()]).toEqual([[], ["left"]]);
		await tap("help");
		await rerender({ disabled: false, group: {}, format: {}, undo: {}, sides: {} });
		expect(off()).toEqual([]);
		await tap("cut");
		expect(log).toEqual(["help", "cut"]);
	});
});

it("A screen reader hears what each item of a toolbar is, and what is on or off", async () => {
	await drawPhone({ undo: { disabled: true } });
	expect(stopsIn(byId("toolbar"))).toEqual([
		"undo [button,disabled]",
		"cut [button]",
		"copy [button]",
		"left [button,selected]",
		"right [button]",
		"help [link]",
		"12 [field]",
	]);
});

it("A toolbar's line goes across it", async () => {
	const { rerender } = await drawPhone();
	expect(classesOf("separator")).toEqual(["line", "ui-orientation-vertical"]);
	await rerender({ orientation: "vertical" });
	expect(classesOf("separator")).toEqual(["line", "ui-orientation-horizontal"]);
});
