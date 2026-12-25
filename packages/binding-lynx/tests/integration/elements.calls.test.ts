// What the app asks Lynx of an element it holds: UI methods, computed styles and queries, answered
// on the main thread after the update they came with.

import { describe, expect, it } from "@rstest/core";

import type { LynxElement } from "../helpers/compile.ts";
import { mountPage } from "../helpers/page.ts";
import { settled } from "../helpers/settled.ts";
import Calls from "./fixtures/elements-calls.svelte";

function callsPage() {
	const handles: Record<string, LynxElement> = {};
	const asked: Promise<{ value: unknown } | { error: unknown }>[] = [];
	const page = mountPage(Calls, {
		keep: (name: string, node: LynxElement) => {
			handles[name] = node;
		},
		mounting: (node: LynxElement) => {
			asked.push(settled(node.invoke("boundingClientRect")));
		},
	});
	// Boundary: every handle is attached as the page mounts.
	const handle = (name: string) => handles[name] as LynxElement;
	return { page, handle, asked };
}

describe("An element's UI method", () => {
	it("answers with Lynx's data", async () => {
		const { page, handle } = callsPage();

		const answer = handle("list").invoke("scrollTo", { offset: 10 });
		await page.settle();

		await expect(answer).resolves.toEqual({ method: "scrollTo", params: { offset: 10 } });
	});

	it("waits for the layout of the update it came with", async () => {
		const { page, handle } = callsPage();

		const answer = settled(handle("list").invoke("scrollTo"));
		page.update({ rows: ["a", "b", "c"] });
		page.runFrame();
		await Promise.resolve();
		expect(page.engine.invoked.map(({ method }) => method)).not.toContain("scrollTo");
		page.runFrame();

		expect(await answer).toEqual({ value: { method: "scrollTo", params: {} } });
	});

	it("called as the page mounts, goes in the first patch and is answered", async () => {
		const { page, asked } = callsPage();

		await page.settle();

		expect(asked).toHaveLength(1);
		expect(await asked[0]).toEqual({ value: { method: "boundingClientRect", params: {} } });
	});

	it("gives a plain view the UI it needs, for good", async () => {
		const { page, handle } = callsPage();

		const answer = handle("plain").invoke("boundingClientRect");
		await page.settle();

		await expect(answer).resolves.toEqual({ method: "boundingClientRect", params: {} });
		expect(page.markup()).toContain("<view flatten=false></view>");
		page.update({ flat: true });
		expect(page.markup()).toContain("<view flatten=false></view>");
	});

	it("rejects when Lynx answers with an error code", async () => {
		const { page, handle } = callsPage();
		page.engine.codes.set("takeScreenshot", 4);

		const answer = settled(handle("list").invoke("takeScreenshot", { format: "png" }));
		await page.settle();

		expect(await answer).toMatchObject({
			error: { message: "takeScreenshot: Lynx answered code 4." },
		});
	});

	it("rejects when Lynx has no UI for the element", async () => {
		const { page, handle } = callsPage();
		page.engine.codes.set("scrollTo", 6);

		const answer = settled(handle("list").invoke("scrollTo"));
		await page.settle();

		expect(await answer).toMatchObject({
			error: { message: "scrollTo: the element has no UI." },
		});
	});

	it("rejects at once for params that can't cross, and the patch still goes", async () => {
		const { page, handle } = callsPage();
		const params: Record<string, unknown> = {};
		params["self"] = params;

		await expect(handle("list").invoke("scrollTo", params)).rejects.toThrow(TypeError);
		page.update({ rows: ["a"] });
		expect(page.markup()).toContain('<text class="row">a</text></scroll-view>');
	});

	it("rejects at once for an element that isn't on the page", async () => {
		const { page, handle } = callsPage();
		const extra = handle("extra");
		page.update({ extra: false });

		await expect(extra.invoke("boundingClientRect")).rejects.toThrow(
			"boundingClientRect: <view> isn't on the page.",
		);
	});

	it("rejects when the element leaves the page before Lynx answers", async () => {
		const { page, handle } = callsPage();

		const answer = settled(handle("extra").invoke("boundingClientRect"));
		page.update({ extra: false });
		await page.settle();

		expect(await answer).toMatchObject({
			error: {
				message:
					"boundingClientRect: the element left the page, or its list row left the screen, before Lynx could answer.",
			},
		});
		expect(page.engine.invoked.map(({ element }) => element.classes)).toEqual(["list"]);
	});
});

describe("An element's computed style", () => {
	it("is what Lynx computed after the update", async () => {
		const { page, handle } = callsPage();

		const color = handle("extra").getComputedStyleProperty("color");
		await page.settle();

		await expect(color).resolves.toBe("red");
	});
});

describe("A query under an element", () => {
	it("answers with the element nodes the app holds", async () => {
		const { page, handle } = callsPage();
		const list = handle("list");

		const first = list.querySelector(".row");
		const all = list.querySelectorAll(".row");
		const none = list.querySelector(".missing");
		await page.settle();

		const rows = await all;
		expect(rows).toHaveLength(2);
		expect(rows[0]).toBe(handle("row a"));
		expect(rows[1]).toBe(handle("row b"));
		expect(await first).toBe(rows[0]);
		expect(await none).toBeNull();
	});
});

describe("A node of a page that ended", () => {
	it("sends nothing and throws nothing, and what would answer rejects", async () => {
		const { page, handle } = callsPage();
		await page.settle();
		const node = handle("extra");

		page.destroy();
		node.setStyleProperty("opacity", 0.5);
		node.setStyleProperties({ opacity: "0.5", width: null });
		const answers = [
			node.invoke("boundingClientRect"),
			node.getComputedStyleProperty("opacity"),
			node.querySelector(".row"),
			node.querySelectorAll(".row"),
		].map((answer) => settled(answer));

		for (const answer of await Promise.all(answers)) {
			expect(answer).toHaveProperty("error");
		}
		expect(page.errors()).toEqual([]);
	});
});
