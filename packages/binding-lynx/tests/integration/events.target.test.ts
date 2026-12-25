import { describe, expect, it } from "@rstest/core";

import type { ElementNode } from "../../src/background/elements/element-node.ts";
import { page as wholePage } from "../../src/background/page/current-page.ts";
import type { UidRuns } from "../../src/shared/elements/uids.ts";
import type { LynxEvent } from "../../src/types/markup.ts";
import { drawnPage, pageOf } from "../helpers/app-page.ts";
import type { AppPage } from "../helpers/app-page.ts";
import type { TestElement } from "../helpers/engine.ts";

const ROW = `<view data-row={n} ontap={(event) => log(event.target)}><image src="a" /><view><text>{n}</text><text>b</text></view></view>`;
const EACH = `<view>{#each rows as n (n)}${ROW}{/each}</view>`;
const LIST = `<list>{#each rows as n (n)}<list-item item-key={String(n)}>${ROW}</list-item>{/each}</list>`;

/** The rows that come first on screen as the user scrolls down, up and down. */
const SCROLLED_TO = [0, 12, 30, 3, 0, 25];

function numbers(count: number): number[] {
	return Array.from({ length: count }, (_, index) => index);
}

function app(
	markup: string,
	rows: number,
): { given: [string, string, Record<string, unknown>]; heard: ElementNode[] } {
	const heard: ElementNode[] = [];
	const log = (target: ElementNode): number => heard.push(target);
	return { given: [markup, "", { rows: numbers(rows), log }], heard };
}

/** The elements in rows on screen. A raw text is no target of Lynx's. */
function inRows(page: AppPage): TestElement[] {
	const found: TestElement[] = [];
	page.engine.find((element) => {
		if (element.tag !== "raw-text" && rowOf(element) !== undefined) {
			found.push(element);
		}
		return false;
	});
	return found;
}

/** The row an element is in, and the way up to it. */
function rowOf(element: TestElement): string | undefined {
	const way: string[] = [];
	for (let each: TestElement | undefined = element; each; each = each.parent) {
		way.push(each.tag);
		if (each.dataset["row"] !== undefined) return `${way.join(" ")} ${Number(each.dataset["row"])}`;
	}
	return undefined;
}

function rowOfTarget(target: ElementNode): string | undefined {
	const way: string[] = [];
	for (let each = target; ; each = each.parent as ElementNode) {
		way.push(each.tag);
		const row = each.attributes.get("data-row");
		if (row !== undefined) return `${way.join(" ")} ${Number(row)}`;
		if (each.parent === null) return undefined;
	}
}

function tap(page: AppPage, element: TestElement): void {
	for (const { handlerName, data } of page.engine.deliver(element, "tap", {})) {
		page.threads.publishEvent(handlerName, data);
	}
}

/** Taps every element in a row, and tells how many it tapped: each is the target of its tap. */
function tapAll(page: AppPage, heard: ElementNode[]): number {
	const elements = inRows(page);
	for (const element of elements) {
		heard.length = 0;
		tap(page, element);
		expect(heard.map(rowOfTarget)).toEqual([rowOf(element)]);
	}
	return elements.length;
}

describe("An event's target", () => {
	it.each(["patch", "first frame"])("is the element tapped, on a page made by a %s", async (by) => {
		const { given, heard } = app(EACH, 12);
		const page = by === "patch" ? pageOf(...given) : drawnPage(...given);
		if (by === "first frame") {
			await page.takenOver();
		}
		expect(tapAll(page, heard)).toBe(60);

		page.update({ rows: [20, ...numbers(12).reverse()] });
		expect(tapAll(page, heard)).toBe(65);

		page.threads.reload();
		await page.answered();
		expect(tapAll(page, heard)).toBe(65);
		expect(page.errors).toEqual([]);
	});

	it.each(["patch", "first frame"])("is the element tapped in a list made by a %s", async (by) => {
		const { given, heard } = app(LIST, 40);
		const page = by === "patch" ? pageOf(...given) : drawnPage(...given);
		if (by === "first frame") {
			await page.takenOver();
		}
		for (const first of SCROLLED_TO) {
			await page.scrollTo(first, 5);
			expect(tapAll(page, heard)).toBeGreaterThanOrEqual(25);
		}
		expect(page.errors).toEqual([]);
	});

	it("is known without a table that grows with each row a list makes", async () => {
		const { given, heard } = app(LIST, 0);
		const page = pageOf(...given);
		// The test's list shows every row until it is scrolled.
		await page.scrollTo(0, 10);
		page.update({ rows: numbers(1500) });
		// Boundary: only its size shows that the table is cut down, and nothing public has that.
		const { tree } = page.threads.background as unknown as {
			readonly tree: { readonly uids: UidRuns };
		};
		let most = 0;
		for (let first = 0; first < 1490; first += 10) {
			await page.scrollTo(first, 10);
			most = Math.max(most, tree.uids.count);
		}
		expect(tapAll(page, heard)).toBeGreaterThanOrEqual(50);
		expect(most).toBeLessThan(350);
	});

	it("is the element that listens when that is tapped", () => {
		const same: boolean[] = [];
		const page = pageOf(
			`<view id="a" ontap={(event) => log(event.target === event.currentTarget)}><view id="b" /></view>`,
			"",
			{ log: (value: boolean) => same.push(value) },
		);
		page.tap("a");
		page.tap("b");
		expect(same).toEqual([true, false]);
	});

	it("is the page for a tap beside every element", () => {
		const page = pageOf(`<view />`);
		const same: boolean[] = [];
		wholePage.addEventListener("tap", ({ target, currentTarget }: LynxEvent) => {
			same.push(target === currentTarget);
		});
		page.update({});
		tap(page, page.engine.inspect(page.engine.page));
		expect(same).toEqual([true]);
	});

	it("is an element off the page when the one tapped has left it meanwhile", async () => {
		const heard: ElementNode[] = [];
		const page = pageOf(
			`<view id="a" ontap={(event) => log(event.target, event.currentTarget)}>{#if shown}<view id="b" data-n={1} />{/if}</view>`,
			"",
			{
				shown: true,
				log: (target: ElementNode, current: ElementNode) => heard.push(target, current),
			},
		);
		const sent = page.engine.deliver(page.byId("b"), "tap", {});
		page.update({ shown: false });
		for (const { handlerName, data } of sent) {
			page.threads.publishEvent(handlerName, data);
		}

		const [target, current] = heard;
		expect(target).toMatchObject({ id: "b", dataset: { n: 1 } });
		expect(current?.contains(target)).toBe(false);
		await expect(target?.invoke("focus")).rejects.toThrow("isn't on the page");
		expect(page.errors).toEqual([]);
	});
});
