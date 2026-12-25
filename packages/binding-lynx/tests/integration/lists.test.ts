// A list's rows on a fake of Lynx's list, which asks for a row as it comes on screen and hands it
// back when it has left: what is made, and that a row always shows what the app last gave it.

import { describe, expect, it } from "@rstest/core";
import * as fc from "fast-check";

import type { LynxElement } from "../helpers/compile.ts";
import { pageOf } from "../helpers/drawn.ts";
import type { TestElement } from "../helpers/engine.ts";
import type { TestList } from "../helpers/list.ts";
import { endPages, mountPage } from "../helpers/page.ts";
import type { TestPage } from "../helpers/page.ts";
import { settled } from "../helpers/settled.ts";
import Page from "./fixtures/lists-page.svelte";
import Strays from "./fixtures/lists-strays.svelte";
import type { RowData } from "./fixtures/row-data.ts";

const rowsOf = (...labels: string[]): RowData[] => labels.map((label) => ({ id: label, label }));

/** `count` rows, `r0` and on. */
const manyRows = (count: number): RowData[] => {
	return rowsOf(...Array.from({ length: count }, (_, index) => `r${index}`));
};

const isList = ({ tag }: TestElement): boolean => tag === "list";

function listOf<Props extends Record<string, unknown>>(page: TestPage<Props>): TestList {
	const list = page.engine.find(isList)?.list;
	if (list === undefined) throw new Error("The page has no list");
	return list;
}

/** A page whose list shows `count` rows; before its first row comes, the screen has no limit. */
function mountRows(rows: RowData[], count: number, props = {}): TestPage<Record<string, unknown>> {
	const page = mountPage<Record<string, unknown>>(Page, { ...props, rows: [] });
	listOf(page).scrollTo(0, count);
	page.update({ rows });
	return page;
}

function withInner(label: string, ...inner: string[]): RowData {
	return { id: label, label, inner: inner.map((each) => ({ id: each, label: each })) };
}

function withOneInner(label: string): RowData {
	return { id: "a", label: "a", inner: [{ id: "i", label }] };
}

/** How many rows of the list have elements. */
function held(page: TestPage<Record<string, unknown>>): number {
	return page.engine.find(isList)?.children.length ?? 0;
}

/** Scrolls by a row at a time from `from` to `to`, two rows on screen, with a frame after each. */
function scroll(page: TestPage<Record<string, unknown>>, from: number, to: number): void {
	for (let first = from; first <= to; first++) {
		listOf(page).scrollTo(first, 2);
		page.frame();
	}
}

/** The text of each row on screen. */
function shownTexts(list: TestList): string[] {
	const textOf = (element: TestElement): string => {
		const { text } = Object.fromEntries(element.attributes);
		const own = element.tag === "raw-text" ? String(text) : "";
		return own + (element.list?.shown ?? element.children).map(textOf).join(" ");
	};
	return list.shown.map(textOf);
}

describe("A list", () => {
	it("makes only the rows Lynx asks for, with what Lynx reads of every row", () => {
		const page = mountRows(manyRows(1000), 3);

		// A view, a list, and three rows of a list item, a text and its raw text.
		expect(page.made()).toBe(2 + 3 * 3);
		expect(listOf(page).rowKeys).toHaveLength(1000);
		expect(shownTexts(listOf(page))).toEqual(["r0", "r1", "r2"]);
		expect(page.errors()).toEqual([]);
	});

	it("makes a row as it comes on screen, and shows it again without making it", () => {
		const page = mountRows(manyRows(10), 2);
		const list = listOf(page);

		list.scrollTo(4, 2);
		expect(shownTexts(list)).toEqual(["r4", "r5"]);
		const made = page.made();
		list.scrollTo(0, 2);

		expect(shownTexts(list)).toEqual(["r0", "r1"]);
		expect(page.made()).toBe(made);
	});

	it("answers Lynx when it asks for several rows at once", () => {
		const page = mountRows([], 4);
		listOf(page).asksForSeveral = true;

		page.update({ rows: manyRows(10) });

		expect(shownTexts(listOf(page))).toEqual(["r0", "r1", "r2", "r3"]);
		expect(page.errors()).toEqual([]);
	});

	describe("a row that isn't made", () => {
		it("comes on screen with every change it got before", () => {
			const page = mountRows(manyRows(5), 1);

			page.update({ rows: manyRows(5).map((row) => ({ ...row, label: `${row.label}!` })) });
			page.update({ rows: manyRows(5).map((row) => ({ ...row, label: row.label, open: true })) });
			listOf(page).scrollTo(3, 1);

			expect(listOf(page).shown[0]?.classes).toBe("open");
			expect(shownTexts(listOf(page))).toEqual(["r3 r3 open"]);
		});

		it("is never made when it is removed first", () => {
			const page = mountRows(manyRows(5), 1);
			const made = page.made();

			page.update({ rows: manyRows(1) });
			listOf(page).scrollTo(0, 5);

			expect(page.made()).toBe(made);
			expect(shownTexts(listOf(page))).toEqual(["r0"]);
			expect(page.errors()).toEqual([]);
		});

		it("rejects a method of an element in it, and says why", async () => {
			const elements = new Map<unknown, LynxElement>();
			const onrow = (id: unknown, element: LynxElement): void => void elements.set(id, element);
			const page = mountRows(manyRows(5), 1, { onrow });

			const element = elements.get("r4");
			const answers = [
				settled(element?.invoke("boundingClientRect") ?? Promise.resolve()),
				settled(element?.getComputedStyleProperty("color") ?? Promise.resolve()),
				settled(element?.querySelector("text") ?? Promise.resolve()),
			];
			await page.settle();

			const reason = "the element is in a list row that isn't near the screen.";
			const settledAnswers = await Promise.all(answers);
			const messages = settledAnswers.map((answer) => {
				return "error" in answer ? String(answer.error) : "answered";
			});
			expect(messages).toEqual([
				`Error: boundingClientRect: ${reason}`,
				`Error: getComputedStyleProperty: ${reason}`,
				`Error: querySelector: ${reason}`,
			]);
			expect(page.errors()).toEqual([]);
		});

		it("answers a method called as the row mounts, when Lynx then asks for the row", async () => {
			const answers: Promise<unknown>[] = [];
			const onrow = (_id: unknown, element: LynxElement): void => {
				answers.push(element.invoke("boundingClientRect"));
			};
			const page = mountRows(manyRows(1), 1, { onrow });

			await page.settle();

			expect(await Promise.all(answers)).toEqual([{ method: "boundingClientRect", params: {} }]);
		});
	});

	describe("a change of the rows", () => {
		it("moves rows without making them again", () => {
			const page = mountRows(rowsOf("a", "b", "c", "d"), 4);
			const made = page.made();

			page.update({ rows: rowsOf("d", "b", "a", "c") });

			expect(shownTexts(listOf(page))).toEqual(["d", "b", "a", "c"]);
			expect(page.made()).toBe(made);
			expect(page.errors()).toEqual([]);
		});

		it("frees a removed row at the patch after Lynx hands it back", () => {
			const page = mountRows(rowsOf("a", "b"), 2);
			const list = page.engine.find(isList);

			page.update({ rows: rowsOf("b") });
			expect(shownTexts(listOf(page))).toEqual(["b"]);
			expect(list?.children).toHaveLength(2);
			page.update({ rows: rowsOf("b", "c") });

			expect(list?.children).toHaveLength(2);
			expect(shownTexts(listOf(page))).toEqual(["b", "c"]);
		});

		it("makes a row with another key again, as another row", () => {
			const page = mountRows([{ id: 1, label: "one", key: "a" }], 1);

			page.update({ rows: [{ id: 1, label: "one", key: "b" }] });

			expect(listOf(page).rowKeys).toEqual(["b"]);
			expect(shownTexts(listOf(page))).toEqual(["one"]);
			expect(page.errors()).toEqual([]);
		});

		it("tells Lynx a row's new attributes, and what one it lost is without it", () => {
			const page = mountRows([{ id: "a", label: "a", wide: true, size: 40, keeps: true }], 1);
			expect(listOf(page).toldOf.get("a")).toEqual({
				position: 0,
				"item-key": "a",
				"full-span": true,
				"estimated-main-axis-size-px": 40,
				recyclable: false,
			});

			page.update({ rows: [{ id: "a", label: "a", size: 50 }] });

			expect(listOf(page).toldOf.get("a")).toEqual({
				from: 0,
				to: 0,
				flush: false,
				"item-key": "a",
				"full-span": false,
				"sticky-top": false,
				"sticky-bottom": false,
				"estimated-main-axis-size-px": 50,
				recyclable: true,
			});
			expect(listOf(page).shown[0]?.attributes.has("full-span")).toBe(false);
		});

		it("hears a tap on a row made late, with what the row has now", () => {
			const taps: string[] = [];
			const ontap = (label: string): void => void taps.push(label);
			const page = mountRows(manyRows(5), 1, { ontap });
			page.update({ rows: manyRows(5).map((row) => ({ ...row, label: `${row.label}!` })) });
			listOf(page).scrollTo(4, 1);

			const text = page.engine.find(({ tag, parent }) => {
				return tag === "text" && parent === listOf(page).shown[0];
			});
			page.fire(text as TestElement, "tap");

			expect(taps).toEqual(["r4!"]);
		});
	});

	describe("in a row of a list", () => {
		it("makes its rows when the outer row is made, and changes them after", () => {
			const page = mountRows([withInner("a", "a1"), withInner("b", "b1", "b2")], 1);
			const made = page.made();

			page.update({ rows: [withInner("a", "a1"), withInner("b", "b2", "b3")] });
			expect(page.made()).toBe(made);
			listOf(page).scrollTo(1, 1);
			expect(shownTexts(listOf(page))).toEqual(["b b2 b3"]);
			page.update({ rows: [withInner("a", "a1"), withInner("b", "b3")] });

			expect(shownTexts(listOf(page))).toEqual(["b b3"]);
			expect(page.errors()).toEqual([]);
		});
	});

	describe("rows off screen", () => {
		it("keep their elements for up to two screens, then go but for the last screen", () => {
			const page = mountRows(manyRows(50), 2);

			scroll(page, 1, 4);
			expect(held(page)).toBe(6);
			scroll(page, 5, 5);
			expect(held(page)).toBe(4);
			scroll(page, 6, 40);

			expect(held(page)).toBeLessThanOrEqual(6);
			expect(page.errors()).toEqual([]);
		});

		it("come back as the app has them now, and change after", () => {
			const page = mountRows([{ id: "a", label: "a", open: true }, ...manyRows(20)], 2);
			scroll(page, 1, 15);
			const made = page.made();

			page.update({ rows: [{ id: "a", label: "A", open: true }, ...manyRows(20)] });
			expect(page.made()).toBe(made);
			listOf(page).scrollTo(0, 2);
			expect(shownTexts(listOf(page))).toEqual(["A A open", "r0"]);
			expect(page.made()).toBeGreaterThan(made);
			page.update({ rows: [{ id: "a", label: "A" }, ...manyRows(20)] });

			expect(shownTexts(listOf(page))).toEqual(["A", "r0"]);
			expect(page.errors()).toEqual([]);
		});

		it("keep their elements when they come back before the background has answered", () => {
			const page = mountRows(manyRows(20), 2);
			for (let first = 1; first <= 5; first++) {
				listOf(page).scrollTo(first, 2);
			}
			const made = page.made();
			page.frame({ answers: false });
			listOf(page).scrollTo(0, 2);
			page.update({ rows: manyRows(20).map((row) => ({ ...row, label: `${row.label}!` })) });

			expect(shownTexts(listOf(page))).toEqual(["r0!", "r1!"]);
			expect(page.made()).toBe(made);
			// Of the seven seen, three were asked for, and only the one still off screen went.
			expect(held(page)).toBe(6);
		});

		it("keep the UI a method gave an element, when they are made again", async () => {
			const elements = new Map<unknown, LynxElement>();
			const onrow = (id: unknown, element: LynxElement): void => void elements.set(id, element);
			const page = mountRows(manyRows(20), 2, { onrow });
			const answer = elements.get("r0")?.invoke("boundingClientRect");
			await page.settle();
			await answer;
			const made = page.made();

			scroll(page, 1, 15);
			listOf(page).scrollTo(0, 2);

			expect(page.made()).toBeGreaterThan(made);
			const text = listOf(page).shown[0]?.children[0];
			expect(text?.tag).toBe("text");
			expect(text?.attributes.get("flatten")).toBe(false);
		});

		it("reject a method whose element goes before Lynx answers", async () => {
			const elements = new Map<unknown, LynxElement>();
			const onrow = (id: unknown, element: LynxElement): void => void elements.set(id, element);
			const page = mountRows(manyRows(20), 2, { onrow });
			for (let first = 1; first <= 5; first++) {
				listOf(page).scrollTo(first, 2);
			}

			const answer = settled(elements.get("r0")?.invoke("boundingClientRect") ?? Promise.resolve());
			page.frame();
			await page.settle();

			expect(await answer).toMatchObject({
				error: {
					message:
						"boundingClientRect: the element left the page, or its list row left the screen, before Lynx could answer.",
				},
			});
		});

		it("are asked for once, and go without telling Lynx of a change", () => {
			const page = mountRows(manyRows(20), 2);
			const { told } = listOf(page);
			for (let first = 1; first <= 5; first++) {
				listOf(page).scrollTo(first, 2);
			}
			page.frame({ answers: false });
			expect(page.rowsAsked()).toBe(3);
			listOf(page).scrollTo(6, 2);
			page.frame({ answers: false });

			expect(page.rowsAsked()).toBe(3);
			page.update({});
			expect(held(page)).toBe(5);
			expect(listOf(page).told).toBe(told);
		});

		it("stay when the app says recyclable={false}", () => {
			const page = mountRows([{ id: "a", label: "a", keeps: true }, ...manyRows(20)], 2);
			const kept = listOf(page).shown[0];
			listOf(page).handsBackAll = true;

			scroll(page, 1, 15);
			listOf(page).scrollTo(0, 2);

			expect(listOf(page).shown[0]).toBe(kept);
		});

		it("are written whole with a change that is still to be sent, in a list in them too", () => {
			const page = mountRows([withOneInner("old"), ...manyRows(20)], 2);
			for (let first = 1; first <= 5; first++) {
				listOf(page).scrollTo(first, 2);
			}

			page.change({ rows: [withOneInner("new"), ...manyRows(20)] });
			page.frame();
			listOf(page).scrollTo(0, 2);

			expect(shownTexts(listOf(page))).toEqual(["a new", "r0"]);
			expect(page.errors()).toEqual([]);
		});

		it("that weren't made are written again when their changes outgrow them", () => {
			const page = mountRows(manyRows(3), 1);
			const asked = (): number => page.rowsAsked();

			page.update({ rows: manyRows(3).map((row) => ({ ...row, label: "short" })) });
			page.frame();
			expect(asked()).toBe(0);
			for (let count = 0; count < 100; count++) {
				page.update({ rows: manyRows(3).map((row) => ({ ...row, label: `count ${count}` })) });
				page.frame();
			}

			expect(asked()).toBeGreaterThan(2);
			expect(asked()).toBeLessThan(40);
			listOf(page).scrollTo(0, 3);
			expect(shownTexts(listOf(page))).toEqual(["count 99", "count 99", "count 99"]);
			expect(page.errors()).toEqual([]);
		});
	});

	it("stops answering Lynx when it leaves the page", () => {
		const page = mountPage(Page, { rows: rowsOf("a"), shown: true });
		const list = listOf(page);

		page.update({ shown: false });

		expect(list.callbacks).toEqual({ one: null, takeBack: null, several: null });
		expect(page.markup()).toBe("<view></view>");
		page.update({ shown: true, rows: rowsOf("b") });
		expect(shownTexts(listOf(page))).toEqual(["b"]);
		page.reload();
		expect(shownTexts(listOf(page))).toEqual(["b"]);
		expect(page.errors()).toEqual([]);
	});

	it("leaves out a row without a key and reports it once, then shows it when it gets one", () => {
		const page = mountPage(Strays, { keys: ["a", undefined, undefined] });

		expect(shownTexts(listOf(page))).toEqual(["a"]);
		expect(page.errors().map(String)).toEqual([
			"Error: <list-item> 3 of a <list> doesn't show: it has no item-key. Give each one of its own, such as item-key={item.id}.",
		]);
		page.update({ keys: ["a", "b", undefined] });

		expect(shownTexts(listOf(page))).toEqual(["a", "b"]);
	});

	it("warns of what isn't a row, and once of reuse-identifier", () => {
		const page = mountPage(Strays, { keys: ["a", "b"] });

		expect(shownTexts(listOf(page))).toEqual(["a", "b"]);
		expect(page.warnings).toEqual([
			"<view> in a <list> doesn't show: put it in a <list-item>.",
			"reuse-identifier does nothing: a row's elements never go to another row.",
		]);
	});

	it("shows what a page mounted with the same rows shows, after any changes and scrolls", async () => {
		const row = fc.record(
			{
				id: fc.nat(11),
				label: fc.constantFrom("x", "y", "z"),
				key: fc.constantFrom("", "k1", "k2"),
				wide: fc.boolean(),
				size: fc.nat(3),
				open: fc.boolean(),
				inner: fc.uniqueArray(
					fc.record({ id: fc.constantFrom("i", "j", "k"), label: fc.constantFrom("x", "y") }),
					{ selector: ({ id }) => id },
				),
			},
			{ requiredKeys: ["id", "label"] },
		);
		const rows = fc
			.uniqueArray(row, { selector: ({ id }) => id, maxLength: 9 })
			// The key is of the row's own, but may change.
			.map((all) => all.map(({ key, ...rest }) => ({ ...rest, key: `${rest.id}${key ?? ""}` })));
		const step = fc.record({
			rows: fc.option(rows),
			first: fc.nat(6),
			count: fc.integer({ min: 1, max: 4 }),
			isSent: fc.boolean(),
			frame: fc.constantFrom("none", "unanswered", "answered"),
		});
		await fc.assert(
			fc.property(rows, fc.array(step, { minLength: 1, maxLength: 12 }), (initial, steps) => {
				endPages();
				const page = mountRows(initial, 2);
				let current: RowData[] = initial;
				for (const { rows: next, first, count, frame, isSent } of steps) {
					listOf(page).scrollTo(first, count);
					if (next !== null) {
						current = next;
						if (isSent) {
							page.update({ rows: next });
						} else {
							page.change({ rows: next });
						}
					}
					if (frame !== "none") {
						page.frame({ answers: frame === "answered" });
					}
				}
				page.update({});
				listOf(page).scrollTo(0, Infinity);
				const shown = pageOf(page.engine);
				const keys = listOf(page).rowKeys;
				expect(page.errors()).toEqual([]);
				endPages();
				const plain = mountRows(current, Infinity);
				expect(shown).toEqual(pageOf(plain.engine));
				expect(keys).toEqual(listOf(plain).rowKeys);
				endPages();
			}),
			{
				numRuns: 300,
				noDefaultPlugins: true,
				plugins: [fc.defaultReporter({ includeErrorInReport: true })],
			},
		);
	});
});
