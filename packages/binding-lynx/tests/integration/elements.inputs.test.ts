import { describe, expect, it } from "@rstest/core";

import { drawnPage, pageOf } from "../helpers/app-page.ts";
import type { AppPage } from "../helpers/app-page.ts";

const UPPER = `
	let text = $state("ab");
	function write(event) {
		log?.(event.detail.value);
		text = event.detail.value.toUpperCase();
	}`;

const FIELD = `<input id="f" value={text} oninput={write} />`;

/** The methods called on fields. */
function methods(page: AppPage): string[] {
	return page.engine.invoked.map(({ method, params }) => `${method} ${JSON.stringify(params)}`);
}

/** The background hears the fields' events, and the fields get its answers. */
async function settled(page: AppPage): Promise<void> {
	page.heard();
	await page.answered();
	page.heard();
	await page.answered();
}

const STARTS = [
	[`<input id="f" value="ab" />`, "ab"],
	[`<textarea id="f" value={a}></textarea>`, "0"],
	[`<input id="f" value={user} default-value="start" />`, "start"],
	[`<input id="f" value="ab" default-value="start" />`, "ab"],
	[`<input id="f" {...{ value: "ab" }} />`, "ab"],
	[`<svelte:element this={"input"} id="f" value="ab" />`, "ab"],
];

describe("a field's value", () => {
	it.each(STARTS)(
		"is its text in the first frame, which the background keeps: %s",
		async (markup, text) => {
			const drawn = drawnPage(markup, "");
			drawn.engine.__FlushElementTree(drawn.engine.page, {});

			expect(drawn.text("f")).toBe(text);
			await drawn.takenOver();
			expect(drawn.text("f")).toBe(text);
			expect(methods(drawn)).toEqual([]);
			expect(drawn.errors).toEqual([]);
		},
	);

	it.each(STARTS)("is its text when the background makes it: %s", async (markup, text) => {
		const shown = pageOf(`{#if shown}${markup}{/if}`, "", { shown: false });
		shown.update({ shown: true });
		await settled(shown);
		expect(shown.text("f")).toBe(text);
	});

	it("replaces the text, through a spread too, and null clears it", async () => {
		const page = pageOf(`<input id="f" value={user} /><input id="g" {...{ value: user }} />`, "", {
			user: "ab",
		});

		page.update({ user: 5 });
		await settled(page);
		expect([page.text("f"), page.text("g")]).toEqual(["5", "5"]);
		page.update({ user: null });
		await settled(page);
		expect([page.text("f"), page.text("g")]).toEqual(["", ""]);
		expect(page.byId("f").attributes.has("value")).toBe(false);
	});

	it("goes to a field made in the same patch", async () => {
		const page = pageOf(
			`{#if shown}<input id="f" value={text} {@attach () => { text = "late"; }} />{/if}`,
			`let text = $state("ab");`,
			{ shown: false },
		);

		page.update({ shown: true });
		await settled(page);
		expect(page.text("f")).toBe("late");
	});

	it("replaces what the user typed without a listener on the background", async () => {
		const page = pageOf(`<input id="f" value={user} />`, "", { user: "ab" });

		page.type("f", "abc");
		page.update({ user: "" });
		await settled(page);
		expect(page.text("f")).toBe("");
	});

	it("says in development that text in a textarea doesn't show", () => {
		const page = pageOf(`<textarea id="f">{a}</textarea>`);

		expect(page.threads.warnings.join()).toContain("give it as the value");
	});
});

describe("typing", () => {
	it("isn't sent back when the app keeps the text", async () => {
		const page = pageOf(
			`<input id="f" value={text} oninput={(event) => { text = event.detail.value; }} />`,
			`let text = $state("");`,
		);

		page.type("f", "a");
		await settled(page);
		page.type("f", "ab");
		const patches = page.patches.length;
		await settled(page);
		expect(methods(page)).toEqual([]);
		expect(page.patches).toHaveLength(patches);
	});

	it("gets the app's answer, whose own event no handler hears", async () => {
		const log: unknown[] = [];
		const page = pageOf(FIELD, UPPER, { log: (value: unknown) => log.push(value) });

		page.type("f", "abc");
		await settled(page);
		expect(page.text("f")).toBe("ABC");
		expect(log).toEqual(["abc"]);
	});

	it("outruns a late answer, and gets the next one", async () => {
		const page = pageOf(FIELD, UPPER);

		page.type("f", "abc");
		page.heard();
		page.type("f", "abcd");
		await page.answered();
		expect(page.text("f")).toBe("abcd");

		await settled(page);
		expect(page.text("f")).toBe("ABCD");
	});

	it("outruns the app's second change in a row", async () => {
		const page = pageOf(`<input id="f" value={user} oninput={() => {}} />`, "", { user: "ab" });
		page.type("f", "abc");
		await settled(page);

		page.update({ user: "x" });
		page.type("f", "xy");
		page.update({ user: "z" });
		await page.answered();
		expect(page.text("f")).toBe("xy");
	});

	it("comes back when an answer on its way to the field replaced it", async () => {
		const page = pageOf(
			`<input id="f" value={text} oninput={(event) => { text = event.detail.value.trim(); }} />`,
			`let text = $state("");`,
		);
		page.type("f", "a ");
		page.heard();
		page.update({});
		page.type("f", "a b", 2);
		await settled(page);
		expect(page.byId("f").field).toEqual({ text: "a b", caret: [2, 2] });
	});

	it("doesn't block the app's later writes after the same text came twice", async () => {
		const page = pageOf(
			`<input id="f" value={text} oninput={() => { text = "W"; }} /><view id="clear" ontap={() => { text = ""; }} />`,
			`let text = $state("");`,
		);

		page.type("f", "a");
		page.heard();
		page.type("f", "ab");
		page.type("f", "a");
		page.update({});
		await settled(page);
		page.tap("clear");
		await settled(page);
		expect(page.text("f")).toBe("");
	});

	it("is cut by maxlength, and the app hears the text that is left", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`<input id="f" maxlength={3} value={user} oninput={(event) => log(event.detail.value)} />`,
			"",
			{ user: "", log: (value: unknown) => log.push(value) },
		);

		page.update({ user: "abcdef" });
		await settled(page);
		expect(page.text("f")).toBe("abc");
		expect(log).toEqual(["abc"]);
	});

	it("shows in a readonly field, which stays readonly, and the app hears nothing", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`<input id="f" readonly={true} value={user} oninput={(event) => log(event.detail.value)} />`,
			"",
			{ user: "first", log: (value: unknown) => log.push(value) },
		);

		page.update({ user: "second" });
		await settled(page);
		expect(page.text("f")).toBe("second");
		expect(page.engine.lockedFields).toContain(page.byId("f"));
		expect(log).toEqual([]);
	});

	it("before the background runs outlasts the app's first value", async () => {
		const page = drawnPage(FIELD, UPPER);
		page.engine.__FlushElementTree(page.engine.page, {});

		page.type("f", "abc");
		await page.takenOver();
		expect(page.text("f")).toBe("abc");
		await settled(page);
		expect(page.text("f")).toBe("ABC");
	});

	it("in another field isn't taken for this one's", async () => {
		const page = pageOf(
			`<input id="f" value={user} onglobalinput={() => {}} /><input id="g" />`,
			"",
			{ user: "ab" },
		);

		page.type("g", "other");
		await settled(page);
		page.update({ user: "cd" });
		await settled(page);
		expect(page.text("f")).toBe("cd");
	});

	it("gives way to the app's value once the handler is gone", async () => {
		const page = pageOf(
			`<input id="f" value={user} {...shown ? { oninput: () => {} } : {}} />`,
			"",
			{ user: "ab" },
		);

		page.update({ shown: false });
		page.type("f", "abc");
		page.update({ user: "" });
		await settled(page);
		expect(page.text("f")).toBe("");
	});

	it("is heard again after the handler went and came", async () => {
		const page = pageOf(
			`<input id="f" value={user} {...shown ? { oninput: () => {} } : {}} />`,
			"",
			{ user: "ab" },
		);

		page.type("f", "abc");
		page.update({ shown: false });
		page.heard();
		page.update({ shown: true });
		page.update({ user: "" });
		await settled(page);
		expect(page.text("f")).toBe("");
	});
});

describe("the caret", () => {
	it.each([
		["at the end of a longer text", "ab", 2, "[ab]", 4],
		["at the end of a shorter text", "ab ", 3, "ab", 2],
		["where it was inside the text", "abc", 1, "ABC", 1],
		["at the start of the text", "abc", 0, "ABC", 0],
	])("stays %s", async (_, typed, caret, text, expected) => {
		const page = pageOf(
			`<input id="f" value={text} oninput={() => { text = user; }} />`,
			`let text = $state("");`,
			{ user: text },
		);

		page.type("f", typed, caret);
		await settled(page);
		expect(page.byId("f").field).toEqual({ text, caret: [expected, expected] });
	});

	it("isn't set in a field without focus, also when maxlength cut the text", async () => {
		const page = pageOf(`<input id="f" maxlength={3} value={user} />`, "", { user: "ab" });

		page.update({ user: "abcd" });
		await settled(page);
		page.update({ user: "cd" });
		await settled(page);
		expect(methods(page).filter((each) => !each.startsWith("setValue"))).toEqual([]);
	});
});

describe("setValue", () => {
	it("called on the background and then typed over gives way to the same value from the app", async () => {
		const page = pageOf(
			`<input id="f" bind:this={field} value={user} />
			<view id="go" ontap={() => { field.invoke("setValue", { value: "X" }); }} />`,
			`let field = $state();`,
			{ user: "ab" },
		);

		page.tap("go");
		await settled(page);
		page.type("f", "Xy");
		page.update({ user: "X" });
		await settled(page);
		expect(page.text("f")).toBe("X");
	});

	it("called by a main-thread function isn't written again by the app's same answer", async () => {
		const page = pageOf(
			`<input id="f" main-thread:oninput={upper} value={text} oninput={write} />`,
			`${UPPER}
			function upper(event) {
				"main thread";
				event.currentTarget.invoke("setValue", { value: event.detail.value.toUpperCase() });
			}`,
		);

		page.type("f", "abc");
		await settled(page);
		expect(methods(page)).toEqual([`setValue {"value":"ABC"}`]);
	});

	it("called on the background sends no event, and the app's next value applies", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`<input id="f" bind:this={field} value={user} oninput={() => log("input")} />
			<view id="go" ontap={() => field.invoke("setValue", { value: "X" }).then(() => log("done"))} />`,
			`let field = $state();`,
			{ user: "ab", log: (value: unknown) => log.push(value) },
		);

		page.tap("go");
		await settled(page);
		expect(page.text("f")).toBe("X");
		expect(log).toEqual(["done"]);
		page.update({ user: "cd" });
		await settled(page);
		expect(page.text("f")).toBe("cd");
	});

	it("called twice with the same text sends no event either", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`<input id="f" bind:this={field} oninput={() => log("input")} />
			<view id="go" ontap={() => { field.invoke("setValue", { value: "X" }); field.invoke("setValue", { value: "X" }); }} />`,
			`let field = $state();`,
			{ log: (value: unknown) => log.push(value) },
		);

		page.tap("go");
		await settled(page);
		expect(methods(page)).toHaveLength(2);
		expect(log).toEqual([]);
	});

	it("called by a main-thread function doesn't run it again", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`<input id="f" main-thread:oninput={upper} oninput={(event) => log(event.detail.value)} />`,
			`function upper(event) {
				"main thread";
				event.currentTarget.invoke("setValue", { value: event.detail.value.toUpperCase() });
			}`,
			{ log: (value: unknown) => log.push(value) },
		);

		page.type("f", "ab");
		await settled(page);
		expect(page.text("f")).toBe("AB");
		expect(log).toEqual(["ab"]);
		expect(page.errors).toEqual([]);
	});
});

describe("main-thread:oninput", () => {
	const MARKED = `
		function mark(event) {
			"main thread";
			event.currentTarget.setAttribute("title", event.detail.value);
		}`;

	it("comes and goes, and the field goes on", async () => {
		const page = pageOf(
			`<input id="f" value={text} oninput={write} main-thread:oninput={shown ? mark : null} />`,
			`${UPPER}${MARKED}`,
			{ shown: false },
		);

		page.type("f", "a");
		expect(page.title("f")).toBeUndefined();
		await settled(page);
		page.update({ shown: true });
		page.type("f", "Ab");
		expect(page.title("f")).toBe("Ab");
		await settled(page);
		page.update({ shown: false });
		page.type("f", "ABc");
		expect(page.title("f")).toBe("Ab");
		await settled(page);
		expect(page.text("f")).toBe("ABC");
	});

	it("keeps the text from the background when it stops the event", async () => {
		const page = pageOf(
			`<input id="f" value={user} oninput={() => {}} main-thread:oninput={stop} />`,
			`function stop(event) {
				"main thread";
				event.stopImmediatePropagation();
			}`,
			{ user: "ab" },
		);

		page.type("f", "abc");
		page.update({ user: "" });
		await settled(page);
		expect(page.text("f")).toBe("");
	});
});

describe("in a list row", () => {
	const LIST = `
		<list>
			{#each rows as row (row)}
				<list-item item-key={row}><input id={row} value={user} oninput={() => {}} /></list-item>
			{/each}
		</list>`;

	it("a field not made yet starts with the latest value", async () => {
		const page = pageOf(`{#if shown}${LIST}{/if}`, "", {
			rows: ["a", "b", "c"],
			user: "one",
			shown: false,
		});
		page.engine.rowsOnScreen = 1;
		page.update({ shown: true });
		await settled(page);
		page.update({ user: "two" });
		await settled(page);
		expect(page.text("a")).toBe("two");

		page.engine.find(({ tag }) => tag === "list")?.list?.scrollTo(2, 1);
		page.engine.__FlushElementTree(page.engine.page, {});
		expect(page.text("c")).toBe("two");
	});

	it("a field whose row is made while its setValue waits gets its text, and then the app's next value", async () => {
		const log: unknown[] = [];
		const page = pageOf(
			`<view id="go" ontap={() => fields.c.invoke("setValue", { value: "set" }).then(() => log("set"))} />
			{#if shown}<list>{#each rows as row (row)}<list-item item-key={row}><input id={row} bind:this={fields[row]} value={user} /></list-item>{/each}</list>{/if}`,
			"const fields = $state({});",
			{
				rows: ["a", "b", "c"],
				user: "one",
				shown: false,
				log: (value: unknown) => log.push(value),
			},
		);
		page.engine.rowsOnScreen = 1;
		page.update({ shown: true });
		await settled(page);

		page.tap("go");
		page.threads.sendNow();
		page.engine.find(({ tag }) => tag === "list")?.list?.scrollTo(2, 1);
		page.engine.__FlushElementTree(page.engine.page, {});
		page.threads.runFrame();
		page.threads.runFrame();
		await settled(page);
		expect(log).toEqual(["set"]);
		expect(page.text("c")).toBe("set");

		page.update({ user: "two" });
		await settled(page);

		expect(page.text("c")).toBe("two");
	});

	it.each(["", "oninput={() => {}}"])("a field made again has its text, %s", async (listener) => {
		const rows = Array.from({ length: 20 }, (_, index) => `r${index}`);
		const page = pageOf(
			`{#if shown}<list>{#each rows as row (row)}<list-item item-key={row}><input id={row} value={user} ${listener} /></list-item>{/each}</list>{/if}`,
			"",
			{ rows, shown: false, user: "ab" },
		);
		page.engine.rowsOnScreen = 2;
		page.update({ shown: true });
		await settled(page);
		const list = page.engine.find(({ tag }) => tag === "list")?.list;
		const away = async (): Promise<void> => {
			for (let first = 1; first <= 10; first++) {
				list?.scrollTo(first, 2);
				page.engine.__FlushElementTree(page.engine.page, {});
				page.threads.runFrame();
				await page.answered();
			}
			list?.scrollTo(0, 2);
			page.engine.__FlushElementTree(page.engine.page, {});
		};

		const before = page.byId("r0");
		page.type("r0", "abc");
		await settled(page);
		await away();
		expect(page.byId("r0")).not.toBe(before);
		expect(page.text("r0")).toBe("abc");
		await away();
		expect(page.text("r0")).toBe("abc");
		page.update({ user: "cd" });
		await settled(page);
		expect(page.text("r0")).toBe("cd");
	});
});
