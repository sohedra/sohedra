import { describe, expect, it, rstest } from "@rstest/core";

import { AppPage } from "../helpers/app-page.ts";
import type { LynxElement } from "../helpers/compile.ts";

interface Matching {
	hasRowsToMatch: boolean;
	matchNextRow(): void;
}

/** The object with the idle loop's two members. */
function matchingOf(page: AppPage): Matching {
	// Boundary: the page's private tree.
	const { tree } = page.threads.background as unknown as { tree: { hydration: Matching } };
	return tree.hydration;
}

function sixRows(suffix: string): unknown[] {
	return Array.from({ length: 6 }, (_, index) => ({
		id: `r${index}`,
		label: `l${index}${suffix}`,
	}));
}

describe("a row whose match throws when idle", () => {
	it("is reported, and the rows after it are still matched in later turns", async () => {
		const page = new AppPage(
			`<list>{#each rows as row (row.id)}<list-item item-key={row.id}><text>{row.label}</text></list-item>{/each}</list>`,
			"",
			{ rows: sixRows("!") },
			{ mainProps: { rows: sixRows("") } },
		);
		page.engine.rowsOnScreen = 0;
		page.threads.holdToBackground();
		page.threads.renderPage();
		await page.takenOver();
		const matching = matchingOf(page);
		expect(matching.hasRowsToMatch).toBe(true);

		// A turn ends after some milliseconds: here none pass, however busy the machine is.
		rstest.spyOn(Date, "now").mockReturnValue(0);
		const match = matching.matchNextRow.bind(matching);
		let calls = 0;
		matching.matchNextRow = () => {
			calls++;
			if (calls === 2) throw new Error("row 2 can't be matched");
			match();
		};
		const timers = page.threads.runIdle.bind(page.threads);
		let turns = 0;
		while (timers() && turns < 20) {
			turns++;
			await page.answered();
		}

		expect(page.errors).toEqual(["Error: row 2 can't be matched"]);
		expect(matching.hasRowsToMatch).toBe(false);
		// One turn up to the throw, one for the rest, and none after.
		expect(turns).toBe(2);
		expect(calls).toBe(7);
	});
});

describe("rows matched when idle", () => {
	const labels = (suffix = ""): string[] => {
		return Array.from({ length: 12 }, (_, index) => `l${index}${suffix}`);
	};

	/** Twelve rows, two on screen, whose labels differ from those of the first frame. */
	function rowsPage(): AppPage {
		const page = new AppPage(
			`<list>{#each rows as row, index (index)}<list-item item-key={"r" + index}><text>{row}</text><text>{a}</text></list-item>{/each}</list>`,
			"",
			{ rows: labels("!"), a: 1 },
			{ mainProps: { rows: labels(), a: 1 } },
		);
		page.engine.rowsOnScreen = 2;
		page.threads.holdToBackground();
		page.threads.renderPage();
		return page;
	}

	/** Runs the idle turns there are; how many. */
	async function idle(page: AppPage): Promise<number> {
		let turns = 0;
		while (page.threads.runIdle() && turns < 50) {
			turns++;
			await page.answered();
		}
		return turns;
	}

	it("show what the background has, over a change and a reload", async () => {
		const page = rowsPage();
		await page.takenOver();
		expect(page.texts()).toEqual(["l0", "1", "l1", "1"]);

		expect(await idle(page)).toBeGreaterThan(0);
		page.threads.runFrame();
		await page.answered();
		expect(page.texts()).toEqual(["l0!", "1", "l1!", "1"]);
		page.update({ a: 2 });
		await page.answered();
		expect(page.texts()).toEqual(["l0!", "2", "l1!", "2"]);
		await page.scrollTo(10, 2);
		expect(page.texts()).toEqual(["l10!", "2", "l11!", "2"]);

		page.threads.reload();
		await page.answered();
		expect(await idle(page)).toBe(0);
		expect(page.texts()).toEqual(["l0!", "2", "l1!", "2"]);
		expect(page.errors).toEqual([]);
	});

	it("are each told of once as Lynx makes them", async () => {
		const page = rowsPage();
		await page.takenOver();
		await page.scrollTo(2, 2);
		await page.scrollTo(4, 2);
		await page.scrollTo(6, 2);
		const told = page.threads.toBackground.flatMap((message) => {
			return message.t === "rowsMade" ? message.ids : [];
		});
		expect(told.length).toBeGreaterThan(0);
		expect(new Set(told).size).toBe(told.length);
		expect(page.texts()).toEqual(["l6!", "1", "l7!", "1"]);
	});

	it("wait no more once the page reloads or ends", async () => {
		const page = rowsPage();
		await page.takenOver();
		page.threads.reload();
		await page.answered();
		expect(page.texts()).toEqual(["l0!", "1", "l1!", "1"]);
		await idle(page);
		expect(page.texts()).toEqual(["l0!", "1", "l1!", "1"]);

		page.threads.destroy();
		expect(page.threads.runIdle()).toBe(false);
		expect(page.engine.markup()).toBe("");
		expect(page.errors).toEqual([]);
	});

	it("take what code and the app change before their match", async () => {
		const nodes: LynxElement[] = [];
		const heard: unknown[] = [];
		const page = new AppPage(
			`<list>{#each rows as row, index (index)}<list-item item-key={"r" + index}><view id={"v" + index} {...a === 1 ? { onlongpress: () => log("old") } : index === 5 ? { ontap: () => log(row) } : {}} {@attach (node) => user(node)}><text>{row}</text></view></list-item>{/each}</list>`,
			"",
			{
				rows: labels("!"),
				a: 1,
				user: (node: LynxElement) => nodes.push(node),
				log: (value: unknown) => heard.push(value),
			},
			{ mainProps: { rows: labels(), a: 1 } },
		);
		page.engine.rowsOnScreen = 2;
		page.threads.holdToBackground();
		page.threads.renderPage();
		await page.takenOver();

		nodes[5]?.setStyleProperty("color", "red");
		page.update({ a: 2 });
		await page.answered();
		await idle(page);
		await page.scrollTo(5, 1);
		expect(page.texts()).toEqual(["l5!"]);
		expect(page.engine.markup()).toContain("color: red");
		expect(page.byId("v5").listeners).toMatchObject([{ event: "tap" }]);
		page.tap("v5");
		expect(heard).toEqual(["l5!"]);
		await page.scrollTo(6, 1);
		expect(page.byId("v6").listeners).toEqual([]);
		expect(page.errors).toEqual([]);
	});
});
