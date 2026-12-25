import { describe, expect, it } from "@rstest/core";

import { AppPage, drawnPage, pageOf, turn } from "../helpers/app-page.ts";
import { collected } from "../helpers/collected.ts";

/** The ids the main thread told the background are free. */
const freed = ({ threads }: AppPage): number[] => {
	return threads.toBackground.flatMap((sent) => (sent.t === "freed" ? sent.ids : []));
};

describe("runOnBackground", () => {
	it("calls the background's function with state as it is then, and gives its answer", async () => {
		const script = `let total = $state(1);
			const save = async (n) => { total += n; return { total }; };
			const tap = async (event) => {
				"main thread";
				const target = event.currentTarget;
				const { total } = await runOnBackground(save)(2);
				target.setAttribute("title", total);
			};`;
		const page = pageOf(`<view id="x" main-thread:ontap={tap}></view><text>{total}</text>`, script);
		page.tap("x");
		await page.answered();
		expect(page.title("x")).toBe(3);

		page.tap("x");
		await page.answered();
		expect(page.title("x")).toBe(5);
		expect(page.engine.markup()).toContain("5</text>");
		expect(page.errors).toEqual([]);
	});

	it("takes a function written there, a member, and one of a function it captures", async () => {
		const heard: unknown[] = [];
		const script = `
			const inner = () => { "main thread"; runOnBackground(user.log)("member"); };
			function tap() {
				"main thread";
				runOnBackground((n) => {
					log(n + a);
				})(1);
				inner();
			}`;
		const log = (value: unknown): number => heard.push(value);
		const page = pageOf(`<view id="x" main-thread:ontap={tap}></view>`, script, {
			a: 1,
			log,
			user: { log },
		});
		page.update({ a: 5 });
		page.tap("x");
		await page.answered();

		expect(heard).toEqual([6, "member"]);
	});

	it("can call back to the main thread from a function written there", async () => {
		const heard: unknown[] = [];
		const script = `const tap = () => { "main thread";
			runOnBackground(async () => { log(await runOnMainThread(() => { "main thread"; return a + 1; })()); })(); };`;
		const page = pageOf(`<view id="x" main-thread:ontap={tap}></view>`, script, {
			a: 1,
			log: (value: unknown) => heard.push(value),
		});
		page.tap("x");
		await page.answered();
		await page.answered();

		expect(heard).toEqual([2]);
	});

	it.each([
		["what the function throws", `() => { throw new Error("no"); }`, "", "no"],
		[
			"an answer that can't cross",
			"() => { const own = {}; own.own = own; return own; }",
			"",
			"circular",
		],
		["an argument that can't cross", "() => {}", "event.currentTarget", "An element can't go"],
		["a ref as an argument", "() => {}", "ref", "A main-thread ref can't go"],
		["what the function throws that is no error", `() => { throw "none"; }`, "", "none"],
		["a value that is no function", "a", "", "was given no function"],
	])("rejects with %s", async (_, given, argument, problem) => {
		const tap = `async (event) => { "main thread"; const target = event.currentTarget;
			await runOnBackground(${given})(${argument}).catch((error) => target.setAttribute("title", error.message)); }`;
		const page = pageOf(
			`<view id="x" main-thread:ontap={${tap}}></view>`,
			"const ref = mainThreadRef();",
		);
		page.tap("x");
		await page.answered();

		expect(page.title("x")).toContain(problem);
	});

	const saving = `const save = (n) => log(n + a);
		const tap = (event) => { "main thread"; runOnBackground(save)(1).catch((error) => event.currentTarget.setAttribute("title", error.message)); };`;

	it("needs the function itself, in its place", async () => {
		const tap = `(event) => { "main thread"; const target = event.currentTarget;
			try { [a].map(runOnBackground); } catch (error) { target.setAttribute("title", error.message); } }`;
		const page = pageOf(`<view id="x" main-thread:ontap={${tap}}></view>`);
		page.tap("x");
		await page.answered();
		expect(page.title("x")).toContain("with the function itself");
	});

	it("of the first frame waits for the background", async () => {
		const heard: unknown[] = [];
		const page = drawnPage(`<view id="x" main-thread:ontap={tap}></view>`, saving, {
			a: 3,
			log: (value: unknown) => heard.push(value),
		});
		page.tap("x");
		page.tap("x");
		await turn();
		expect(heard).toEqual([]);

		await page.takenOver();
		expect(heard).toEqual([4, 4]);
		page.tap("x");
		await page.answered();
		expect(heard).toEqual([4, 4, 4]);
	});

	it("of the first frame rejects when the background's page has no such function", async () => {
		const script = `${saving} const isHere = log !== undefined;`;
		const page = drawnPage(
			`<view id="x" main-thread:ontap={isHere ? null : tap}></view>`,
			script,
			{ log: () => {} },
			{ mainProps: {} },
		);
		page.tap("x");
		await page.takenOver();

		expect(page.title("x")).toContain("The background has no such function");
	});

	it.each([
		["has no such element", "{#if !log}", "{/if}", ""],
		["failed to start", "", "", 'if (log) throw new Error("no start");'],
	])(
		"of the first frame rejects when the background's page %s",
		async (_, before, after, start) => {
			const page = new AppPage(
				`${before}<view id="x" main-thread:ontap={tap}></view>${after}`,
				`${saving}${start}`,
				{ log: () => {} },
				{ mainProps: {}, startsLate: true },
			);
			page.threads.renderPage();
			const tapped = page.byId("x");
			page.tap("x");
			page.threads.startBackground();
			await page.answered();

			expect(tapped.attributes.get("title")).toContain("The background has no such function");
		},
	);

	it("doesn't get the answer to a call of the page before a reload", async () => {
		const answers: ((value: string) => void)[] = [];
		const script = `const ask = () => new Promise((resolve) => log(resolve));
			const tap = async (event) => { "main thread"; event.currentTarget.setAttribute("title", await runOnBackground(ask)()); };`;
		const page = pageOf(`<view id="x" main-thread:ontap={tap}></view>`, script, {
			log: (answer: (value: string) => void) => answers.push(answer),
		});
		page.tap("x");
		await page.answered();
		page.threads.reload();
		await page.answered();
		page.tap("x");
		await page.answered();
		answers[0]?.("old");
		await page.answered();
		expect(page.title("x")).toBeUndefined();

		answers[1]?.("new");
		await page.answered();
		expect(page.title("x")).toBe("new");
	});

	it("reaches the background after its element is gone", async () => {
		const heard: unknown[] = [];
		const script = `let isHere = $state(true); const close = () => { isHere = false; };
			const tap = async () => { "main thread"; await runOnBackground(close)(); runOnBackground(log)("saved"); };`;
		const page = pageOf(`{#if isHere}<view id="x" main-thread:ontap={tap}></view>{/if}`, script, {
			log: (value: unknown) => heard.push(value),
		});
		page.tap("x");
		await page.answered();
		await page.answered();

		expect(page.engine.markup()).toBe("");
		expect(heard).toEqual(["saved"]);
		expect(page.errors).toEqual([]);
	});

	describe("keeps a function", () => {
		const tap = `() => { "main thread"; runOnBackground(log)(a); }`;
		it("only as long as it is sent or the main thread has it", async () => {
			const page = pageOf(`{#if shown}<view id="x" main-thread:ontap={${tap}}></view>{/if}`, "", {
				log: () => {},
			});
			page.update({ a: 1 });
			page.update({ a: 2 });
			await collected();
			await page.answered();
			expect(freed(page)).toEqual([]);

			page.update({ shown: false });
			await collected();
			await page.answered();
			expect(freed(page)).toHaveLength(1);
		});

		it("that elements take from each other", async () => {
			const heard: unknown[] = [];
			const script = `const tap = ${tap};`;
			const markup = `{#if shown}<view id="x" main-thread:ontap={tap}></view>{:else}<view id="y" main-thread:ontap={tap}></view>{/if}`;
			const page = pageOf(markup, script, { log: (value: unknown) => heard.push(value), a: 1 });
			for (let times = 0; times < 3; times++) {
				page.update({ shown: times % 2 === 1 });
				await collected();
				await page.answered();
			}
			page.tap("y");
			await page.answered();

			expect(heard).toEqual([1]);
		});

		it("until a call with it is answered", async () => {
			const script = `const run = () => runOnMainThread(() => { "main thread"; return runOnBackground(log)(a); })();`;
			const heard: unknown[] = [];
			const page = pageOf(`<view id="x" ontap={run}></view>`, script, {
				a: 2,
				log: (value: unknown) => heard.push(value),
			});
			page.tap("x");
			await page.answered();
			await page.answered();
			await collected();
			await page.answered();

			expect(heard).toEqual([2]);
			expect(freed(page)).toHaveLength(1);
		});
	});

	it("works only in a main-thread function", () => {
		const page = pageOf(`<view id="x" ontap={() => runOnBackground(log)()}></view>`);
		page.tap("x");

		expect(page.errors.join()).toContain("works only in a main-thread function");
	});

	it("rejects when the page reloads before the answer", async () => {
		const script = `const never = () => new Promise(() => {});
			const tap = (event) => { "main thread"; runOnBackground(never)().catch((error) => event.currentTarget.setAttribute("title", error.message)); };`;
		const page = pageOf(`<view id="x" main-thread:ontap={tap}></view>`, script);
		const asked = page.byId("x");
		page.tap("x");
		await page.answered();
		page.threads.reload();
		await page.answered();

		expect(asked.attributes.get("title")).toContain("The page is gone");
	});
});
