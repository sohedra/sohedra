import { describe, expect, it } from "@rstest/core";

import { drawnPage, pageOf, turn } from "../helpers/app-page.ts";

/** A function that runs `body`, then shows `id` on its element. */
const at = (id: string, body: string): string => {
	return `(event) => { "main thread"; ${body}; event.currentTarget.setAttribute("title", "${id}"); }`;
};

/** A function that calls the page's main-thread `add` with the event and `text`. */
function adds(text: string): string {
	return `(event) => { "main thread"; add(event, "${text}"); }`;
}

describe("A main-thread event", () => {
	it("runs the background's handler of the element after the main thread's", () => {
		const heard: string[] = [];
		const markup = `<view id="x" ontap={log} main-thread:ontap={${at("x", "")}}></view>`;
		const page = pageOf(
			markup,
			"",
			{ log: () => heard.push(String(page.title("x"))) },
			{ mainProps: {} },
		);
		page.tap("x");

		expect(heard).toEqual(["x"]);
	});

	it("stops where a function stops it", () => {
		const heard: string[] = [];
		const inner = `<view id="y" ontap={log} main-thread:ontap={${at("y", "event.stopPropagation()")}}></view>`;
		const markup = `<view id="x" ontap={log} main-thread:ontap={${at("x", "")}}>${inner}</view>`;
		const page = pageOf(markup, "", {
			log: (event: { currentTarget: { id: string } }) => heard.push(event.currentTarget.id),
		});
		page.tap("y");

		expect([page.title("x"), page.title("y")]).toEqual([undefined, "y"]);
		expect(heard).toEqual(["y"]);
	});

	it("stops the element's own background handler with stopImmediatePropagation", () => {
		const heard: string[] = [];
		const stop = at("x", "event.stopImmediatePropagation()");
		const page = pageOf(`<view id="x" ontap={log} main-thread:ontap={${stop}}></view>`, "", {
			log: () => heard.push("x"),
		});
		page.tap("x");

		expect(heard).toEqual([]);
	});

	it("gives another function, or none, without keeping a catch", () => {
		const inner = `<view id="y" main-thread:oncatchtap={shown ? ${at("y", "")} : null}></view>`;
		const markup = `<view id="x" main-thread:ontap={${at("x", "")}}>${inner}</view>`;
		const page = pageOf(markup);
		page.tap("y");
		expect([page.title("x"), page.title("y")]).toEqual([undefined, "y"]);

		page.update({ shown: false });
		page.tap("y");
		expect(page.title("x")).toBe("x");
	});

	it("runs each listener of an element in its phase", () => {
		const script = `const add = (event, text) => {
			"main thread";
			const { currentTarget } = event;
			currentTarget.setAttribute("title", (currentTarget.getAttribute("title") ?? "") + text);
		};`;
		const markup = `<view id="x" main-thread:ontap={${adds("bubble ")}} main-thread:ontapcapture={${adds("capture ")}} main-thread:onglobaltap={${adds("global ")}}></view>`;
		const page = pageOf(markup, script);
		page.tap("x");

		expect(page.title("x")).toBe("global capture bubble ");
	});

	it("keeps the other thread's handler when one goes", () => {
		const heard: string[] = [];
		const markup = `<view id="x" {...user} main-thread:ontap={b ? ${at("x", "")} : null}></view>`;
		const given = { user: { ontap: () => heard.push("x") }, b: 1 };
		const page = pageOf(markup, "", given);
		page.update({ b: 0 });
		page.tap("x");
		expect([page.title("x"), heard]).toEqual([undefined, ["x"]]);

		page.update({ b: 1 });
		page.update({ user: {} });
		page.tap("x");
		expect([page.title("x"), heard]).toEqual(["x", ["x"]]);
	});

	it("reports what a function throws, or an async one rejects with", async () => {
		const script = `
			const fail = () => { "main thread"; throw new Error("now"); };
			const later = async () => { "main thread"; throw new Error("later"); };
		`;
		const markup = `<view id="x" main-thread:ontap={fail}></view><view id="y" main-thread:ontap={later}></view>`;
		const page = pageOf(markup, script);
		page.tap("x");
		page.tap("y");
		await turn();

		expect(page.errors).toEqual(["Error: now", "Error: later"]);
	});

	it("is asked for in the first frame when an event gets another value", () => {
		const page = drawnPage(`<view id="x" main-thread:ontap={a}></view>`, "", { a: 1 });
		expect(page.errors.join()).toContain("isn't a main-thread function");
		page.tap("x");
		expect(page.errors).toHaveLength(1);
	});

	it("flushes once for all a function changes", async () => {
		const change = `
			event.currentTarget.setStyleProperty("opacity", 0);
			event.currentTarget.setStyleProperties({ color: "red" });
		`;
		const page = pageOf(`<view id="x" main-thread:ontap={${at("x", change)}}></view>`);
		const flushes = page.threads.flushes.length;
		page.tap("x");
		expect(page.threads.flushes).toHaveLength(flushes);
		await turn();

		expect(page.threads.flushes).toHaveLength(flushes + 1);
	});

	it.each([
		["main-thread:bindtap={f}", "write an event, as main-thread:ontap"],
		["main-thread:onbindlongpress={f}", "write an event, as main-thread:onlongpress"],
		["main-thread:ontap={log}", 'Start its body with "main thread"'],
	])("tells of %s", (attribute, problem) => {
		const script = `const f = () => { "main thread"; };`;
		const page = pageOf(`<view ${attribute}></view>`, script, { log: () => {} });

		expect([...page.threads.warnings, ...page.errors].join()).toContain(problem);
	});
});
