import { describe, expect, it } from "@rstest/core";

import { AppPage, pageOf } from "../helpers/app-page.ts";

/** The background hears the fields' events, and both threads answer until nothing waits. */
async function settle(page: AppPage): Promise<void> {
	for (let turn = 0; turn < 3; turn++) {
		page.heard();
		await page.answered();
		page.threads.runFrame();
		await page.answered();
	}
}

const CIRCULAR = "const circular = {}; circular.self = circular;";
const SET = `field.invoke("setValue", { value: "set" })`;

/** What a handler does with the field, how the call ends, and the text the field then has. */
const CALLS = [
	["setValue", SET, "ok", "set"],
	["setValue with a number", `field.invoke("setValue", { value: 5 })`, "ok", "5"],
	["setValue with a caret", `field.invoke("setValue", { value: "abc", cursor: 1 })`, "ok", "abc"],
	["setValue without a value", `field.invoke("setValue", {})`, "ok", "ab"],
	["setValue without parameters", `field.invoke("setValue")`, "ok", "ab"],
	["setValue with what JSON can't write", `field.invoke("setValue", circular)`, "circular", "ab"],
	[
		"setValue, then another value",
		`(() => { const call = ${SET}; text = "own"; return call; })()`,
		"ok",
		"own",
	],
	["another value, then setValue", `(() => { text = "own"; return ${SET}; })()`, "ok", "own"],
	["setValue on a view", `other.invoke("setValue", { value: "x" })`, "ok", "ab"],
] as const;

describe.each([
	["with", "oninput={(event) => { text = event.detail.value; }}"],
	["without", ""],
])("a field's text, %s a listener", (_, listener) => {
	it.each(CALLS)("after %s", async (_name, call, end, shown) => {
		const log: string[] = [];
		const page = pageOf(
			`<view id="go" ontap={go} bind:this={other}></view>
			<input id="f" bind:this={field} value={text} ${listener} />
			<view id="write" ontap={() => { text = "written"; }}></view>`,
			`let text = $state("ab"), field = $state(), other = $state();
			${CIRCULAR}
			const go = () => { ${call}.then(() => log("ok"), (error) => log(error.message)); };`,
			{ log: (line: string) => log.push(line) },
			{ mainProps: {} },
		);
		await settle(page);

		page.tap("go");
		await settle(page);
		expect(log).toEqual([expect.stringContaining(end)]);
		expect(page.text("f")).toBe(shown);

		page.type("f", "typed");
		await settle(page);
		expect(page.text("f")).toBe("typed");
		page.tap("write");
		await settle(page);
		expect(page.text("f")).toBe("written");
		expect(page.errors).toEqual([]);
	});
});

describe("setValue on an element that is no field", () => {
	it("goes to Lynx, also from a row that comes on screen with it", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`{#if shown}<list><list-item item-key="k"><view id="v" title="t" {@attach (node) => log(node.invoke("setValue", { value: "x" }))}></view></list-item></list>{/if}`,
			"",
			{ shown: false, log: (answer: unknown) => log.push(answer) },
		);
		page.engine.rowsOnScreen = 1;
		page.update({ shown: true });
		await settle(page);
		expect(await log[0]).toEqual({ method: "setValue", params: { value: "x" } });
		expect(page.errors).toEqual([]);
	});
});

describe("a field's text", () => {
	it("in each row is the one typed there, until the app writes another", async () => {
		const ids = Array.from({ length: 8 }, (_, index) => `r${index}`);
		const page = pageOf(
			`{#if shown}<list>{#each rows as row (row)}<list-item item-key={row}><input id={row} value={user + row} /></list-item>{/each}</list>{/if}`,
			"",
			{ rows: ids, user: "", shown: false },
		);
		page.engine.rowsOnScreen = 2;
		page.update({ shown: true });
		await settle(page);
		/** Shows every row, two at a time; the text each had. */
		const shown = async (type?: (id: string) => void): Promise<(string | undefined)[]> => {
			const texts: (string | undefined)[] = [];
			for (let first = 0; first < ids.length; first += 2) {
				await page.scrollTo(first, 2);
				await settle(page);
				for (const id of ids.slice(first, first + 2)) {
					texts.push(page.text(id));
					type?.(id);
				}
				await settle(page);
			}
			return texts;
		};

		expect(await shown((id) => page.type(id, `typed ${id}`))).toEqual(ids);
		expect(await shown()).toEqual(ids.map((id) => `typed ${id}`));
		page.update({ user: "new " });
		await settle(page);
		expect(await shown()).toEqual(ids.map((id) => `new ${id}`));
		expect(page.errors).toEqual([]);
	});

	it("a UI method of a field that is not setValue is Lynx's own, and leaves the field's text", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`<view id="go" ontap={() => field.invoke("focus").then(() => log("ok"), (error) => log(error.message))}><text>go</text></view>
			<input id="f" bind:this={field} value={user} />`,
			`let field = $state();`,
			{ user: "ab", log: (line: unknown) => log.push(line) },
		);
		await page.answered();
		page.tap("go");
		await settle(page);

		expect(page.engine.invoked.map(({ method }) => method)).toEqual(["focus"]);
		expect(log).toEqual(["ok"]);
		page.update({ user: "cd" });
		await page.answered();
		expect(page.byId("f").field?.text).toBe("cd");
		expect(page.errors).toEqual([]);
	});
});

/** A list with the field in its last row; the tap calls `setValue` on it, then runs `beside`. */
async function refusing(beside = ""): Promise<{
	readonly page: AppPage;
	readonly log: unknown[];
	/** Shows the two rows from `first`. */
	scroll(first: number): Promise<void>;
	/** Calls `setValue`, until it is answered. */
	call(): Promise<void>;
}> {
	const log: unknown[] = [];
	const rows = Array.from({ length: 40 }, (_, index) => ({ id: `r${index}` }));
	const page = new AppPage(
		`<view id="go" ontap={go}><text>go</text></view>
		<list>{#each rows as row, index (row.id)}<list-item item-key={row.id}>
			{#if index === 39}<input id="f" bind:this={field} value={text} oninput={() => {}} />{:else}<text>{row.id}</text>{/if}
		</list-item>{/each}</list>`,
		`let field = $state();
		let own = $state();
		const text = $derived(own ?? user);
		const go = () => { field.invoke("setValue", { value: "set" }).then(() => log("ok"), (error) => log(error.message)); ${beside} };`,
		{ user: "first", rows, log: (line: unknown) => log.push(line) },
		{ mainProps: { rows: [] } },
	);
	page.engine.rowsOnScreen = 2;
	page.start();
	await settle(page);
	return {
		page,
		log,
		async scroll(first) {
			await page.scrollTo(first, 2);
			await settle(page);
		},
		async call() {
			page.tap("go");
			await settle(page);
		},
	};
}

describe("setValue on a field whose row is not made", () => {
	const REFUSED = "setValue: the element is in a list row that isn't near the screen.";

	it("rejects, and the field shows the values the app gives it later", async () => {
		const { page, log, scroll, call } = await refusing();
		await call();
		expect(log).toEqual([REFUSED]);

		page.update({ user: "new" });
		await scroll(38);
		expect(page.byId("f").field?.text).toBe("new");
		page.update({ user: "newer" });
		await settle(page);
		expect(page.byId("f").field?.text).toBe("newer");
		expect(page.errors).toEqual([]);
	});

	it.each(["set", "other"])("leaves the value set beside it: %s", async (value) => {
		const { page, log, scroll, call } = await refusing(`own = "${value}";`);
		await call();
		expect(log).toEqual([REFUSED]);

		await scroll(38);
		expect(page.byId("f").field?.text).toBe(value);
	});

	it("leaves the text of a field that was on screen before", async () => {
		const { page, log, scroll, call } = await refusing();
		await scroll(38);
		page.engine.type(page.byId("f"), "typed");
		await settle(page);
		// Far enough that the main thread lets go of the field's row.
		for (let first = 32; first > 2; first -= 6) {
			await scroll(first);
		}
		await call();
		expect(log).toEqual([REFUSED]);

		await scroll(38);
		expect(page.byId("f").field?.text).toBe("typed");
	});
});
