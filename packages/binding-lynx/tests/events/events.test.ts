import { afterEach, describe, expect, it } from "@rstest/core";
import { on } from "svelte/events";

import { eventAttribute } from "../../src/elements/event-names.ts";
import { compiled } from "../kit/kit-compile.ts";
import type { TestElement } from "../kit/kit-engine.ts";
import { endPages, mountPage } from "../kit/kit-page.ts";
import type { TestPage } from "../kit/kit-page.ts";

afterEach(endPages);

/** A page of `markup`; `log(text)` gives a handler that writes `text` down. */
function eventPage(
	markup: string,
	props: Record<string, unknown> = {},
): { page: TestPage<Record<string, unknown>>; heard: unknown[] } {
	const heard: unknown[] = [];
	const script =
		"let { log, seen, shown = true, extra = {}, attach } = $props();\nlet count = $state(0);";
	const App = compiled({ "Page.svelte": `<script>\n${script}\n</script>\n\n${markup}` }, "client");
	const page = mountPage<Record<string, unknown>>(App, {
		log: (text: string) => () => heard.push(text),
		seen: (event: unknown) => heard.push(event),
		...props,
	});
	return { page, heard };
}

function byId(page: TestPage<Record<string, unknown>>, id: string): TestElement {
	const found = page.engine.find((element) => element.id === id);
	if (found === undefined) throw new Error(`No element has the id ${id}.`);
	return found;
}

const nested = (parent: string, child = `ontap={log("child")}`): string => {
	return `<view id="parent" ${parent}><view id="child" ${child}></view></view>`;
};

describe("Events", () => {
	it("run the handler with Lynx's event, and show what it changed", async () => {
		const { page, heard } = eventPage(
			`<view id="a" data-n={1} ontap={(event) => { count += 1; seen(event); }}><text>{count}</text></view>`,
		);
		page.fire(byId(page, "a"), "tap", { x: 3 });
		await page.settle();

		expect(heard).toMatchObject([{ type: "tap", target: { dataset: { n: 1 } }, detail: { x: 3 } }]);
		expect(page.markup()).toContain("<text>1</text>");
	});

	it.each([
		["ontap", ["child", "parent"]],
		["oncatchtap", ["child", "parent"]],
		["ontapcapture", ["parent", "child"]],
		["oncatchtapcapture", ["parent"]],
	])("reach a parent with %s in Lynx's order", (attribute, order) => {
		const { page, heard } = eventPage(nested(`${attribute}={log("parent")}`));
		page.fire(byId(page, "child"), "tap");

		expect(heard).toEqual(order);
	});

	it("stop at an element with oncatchtap", () => {
		const { page, heard } = eventPage(nested(`ontap={log("parent")}`, `oncatchtap={log("child")}`));
		page.fire(byId(page, "child"), "tap");

		expect(heard).toEqual(["child"]);
	});

	it("run both ontap and oncatchtap of an element, and no parent's", () => {
		const { page, heard } = eventPage(
			nested(`ontap={log("parent")}`, `ontap={log("bind")} oncatchtap={log("catch")}`),
		);
		page.fire(byId(page, "child"), "tap");

		expect(heard).toEqual(["bind", "catch"]);
	});

	it("reach onglobaltap from anywhere", () => {
		const { page, heard } = eventPage(
			`<view onglobaltap={log("global")} /><view id="other" ontap={log("other")} />`,
		);
		page.fire(byId(page, "other"), "tap");

		expect(heard).toEqual(["global", "other"]);
	});

	it.each([
		["animationstep", "animationStep"],
		["drawend", "drawEnd"],
		["drawstart", "drawStart"],
		["imagetap", "imageTap"],
		["parseend", "parseEnd"],
		["textclick", "textClick"],
		["scrolltoupper", "scrolltoupper"],
		["customThing", "customThing"],
	])("hear on%s as Lynx's %s", (written, name) => {
		const { page, heard } = eventPage(`<view id="a" on${written}={log("heard")} />`);
		page.fire(byId(page, "a"), name);

		expect(heard).toEqual(["heard"]);
	});

	it("run a handler changed later, and none once a spread drops it", () => {
		const { page, heard } = eventPage(`<view id="a" {...extra} />`, {});
		const element = byId(page, "a");
		const tap = (text: string) => ({ ontap: () => heard.push(text) });
		page.update({ extra: tap("one") });
		page.fire(element, "tap");
		page.update({ extra: tap("two") });
		page.fire(element, "tap");
		page.update({ extra: {} });
		page.fire(element, "tap");

		expect(heard).toEqual(["one", "two"]);
		expect(element.listeners).toEqual([]);
	});

	it("keep ontap when oncatchtap beside it goes", () => {
		const heard: string[] = [];
		const bubble = { ontap: () => heard.push("bind") };
		const { page } = eventPage(`<view id="a" {...extra} />`, {
			extra: { ...bubble, oncatchtap: () => heard.push("catch") },
		});
		page.update({ extra: bubble });
		page.fire(byId(page, "a"), "tap");

		expect(heard).toEqual(["bind"]);
	});

	it("run every listener an attachment adds beside the element's own, until it goes", () => {
		const { page, heard } = eventPage(`<view id="a" ontap={log("own")} {@attach attach} />`, {
			attach: (element: Parameters<typeof on>[0]) => on(element, "tap", () => heard.push("added")),
		});
		const element = byId(page, "a");
		page.fire(element, "tap");
		page.update({ attach: undefined });
		page.fire(element, "tap");

		expect(heard).toEqual(["own", "added", "own"]);
	});

	it("report a handler that throws, and run the others", () => {
		const { page, heard } = eventPage(
			nested(`ontap={log("parent")}`, `ontap={() => { throw new Error("broken"); }}`),
		);
		page.fire(byId(page, "child"), "tap");

		expect(heard).toEqual(["parent"]);
		expect(page.errors().map(String)).toEqual([expect.stringContaining("broken")]);
	});

	it("run nothing for an element that left the page while the event was on its way", () => {
		const { page, heard } = eventPage(`{#if shown}<view id="a" ontap={log("a")} />{/if}`);
		const element = byId(page, "a");
		page.update({ shown: false });
		page.fire(element, "tap");

		expect(heard).toEqual([]);
		expect(page.errors()).toEqual([]);
	});

	it("run the new mount's handler after a reload", () => {
		const { page, heard } = eventPage(`<view id="a" ontap={log("a")} />`);
		const old = byId(page, "a");
		page.reload();
		page.fire(old, "tap");
		page.fire(byId(page, "a"), "tap");

		expect(heard).toEqual(["a"]);
	});

	it.each([
		["bindtap", "ontap"],
		["onbindtap", "ontap"],
		["onbindtapcapture", "ontapcapture"],
		["onglobalbindtap", "onglobaltap"],
	])("warn of %s, naming the attribute to write", (written, attribute) => {
		const { page } = eventPage(`<view ${written}={log("a")} {...extra} />`);
		expect(page.warnings).toEqual([`<view ${written}> hears nothing: write ${attribute}.`]);
	});

	it("warn of onbindtap once, also when a spread adds it later", () => {
		const { page } = eventPage(`<view {...extra} />`);
		page.update({ extra: { onbindtap: () => {} } });

		expect(page.warnings).toEqual(["<view onbindtap> hears nothing: write ontap."]);
	});

	it.each([
		["bindtap", "ontap"],
		["catchtap", "oncatchtap"],
		["capture-bindtap", "ontapcapture"],
		["capture-catchtap", "oncatchtapcapture"],
		["global-bindtap", "onglobaltap"],
		["bindimageTap", "onimagetap"],
		["title", null],
	])("name the attribute for %s", (written, attribute) => {
		expect(eventAttribute(written)).toBe(attribute);
	});
});
