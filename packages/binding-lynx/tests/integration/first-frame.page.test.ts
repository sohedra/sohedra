// A whole page with a first frame: both threads, joined as Lynx joins them.

import { describe, expect, it } from "@rstest/core";
import * as fc from "fast-check";
import { flushSync } from "svelte";

import { compiled, inAsyncMode } from "../helpers/compile.ts";
import type { LynxElement, SourceFiles } from "../helpers/compile.ts";
import { pageOf as contentsOf } from "../helpers/drawn.ts";
import { TestEngine } from "../helpers/engine.ts";
import type { TestElement } from "../helpers/engine.ts";
import type { TestList } from "../helpers/list.ts";
import { reactiveProps } from "../helpers/props.svelte.ts";
import { settled } from "../helpers/settled.ts";
import { endThreads, joinThreads } from "../helpers/threads.ts";
import type { Threads } from "../helpers/threads.ts";

const page = (markup: string, script = "let { a } = $props();"): SourceFiles => ({
	"Page.svelte": `<script>\n${script}\n</script>\n\n${markup}`,
});

interface PageUnderTest {
	readonly engine: TestEngine;
	readonly props: Record<string, unknown>;
	readonly threads: Threads;
	/** The misnamed events the background reported. */
	readonly misnamed: string[];
	/** How many patches the background sent. */
	patches(): number;
}

/** A page whose background has mounted, before the engine renders it; `main` is the server copy's data. */
function pageOf(
	files: SourceFiles,
	main: Record<string, unknown>,
	background: Record<string, unknown> = main,
	{ startsLate = false, async = false, firstSendThrows = false } = {},
): PageUnderTest {
	const engine = new TestEngine();
	const props = reactiveProps({ ...background });
	let patches = 0;
	let sendThrows = firstSendThrows;
	const threads = joinThreads({
		engine,
		App: compiled(files, "client", { asBuilt: true, async }),
		props,
		ServerApp: compiled(files, "server", { asBuilt: true, async }),
		serverProps: main,
		startsLate,
		send(params, deliver) {
			if (sendThrows) {
				sendThrows = false;
				throw new Error("sending the first patch threw");
			}
			patches++;
			deliver(params);
		},
	});
	const { warnings: misnamed } = threads;
	return { engine, props, threads, misnamed, patches: () => patches };
}

/** Lets a patch queued for after Svelte's batch go out. */
const sent = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

interface RowProps {
	readonly id: number;
	readonly label: string;
	readonly open?: boolean;
	readonly inner?: readonly string[];
	/** Whether each row of the list in the row has a star. */
	readonly star?: boolean;
}

/** Eight rows with `props`, more than are on screen. */
function eightRows(props: Omit<RowProps, "id">): RowProps[] {
	return Array.from({ length: 8 }, (_, id) => ({ id, ...props }));
}

function listOf({ engine }: PageUnderTest): TestList {
	const list = engine.find(({ tag }) => tag === "list")?.list;
	if (list === undefined) throw new Error("The page has no list");
	return list;
}

/** The text of each row on screen. */
function texts(shown: PageUnderTest): string[] {
	const textOf = (element: TestElement): string => {
		const own = element.tag === "raw-text" ? String(element.attributes.get("text")) : "";
		return own + (element.list?.shown ?? element.children).map(textOf).join(" ");
	};
	return listOf(shown).shown.map(textOf);
}

describe("A page with a first frame", () => {
	it("shows the main thread's frame before the background's message, then sends nothing", () => {
		const { engine, threads, patches } = pageOf(page("<view><text>{a}</text></view>"), { a: "x" });
		threads.holdToBackground();
		threads.renderPage();

		expect(engine.markup()).toBe("<view><text>x</text></view>");
		const { made } = engine;
		threads.releaseToBackground();

		expect(patches()).toBe(0);
		expect(engine.made).toBe(made);
	});

	it("changes what differs in one patch, keeping the elements on screen", () => {
		const files = page("<view title={a}><text>{a}</text></view>");
		const { engine, threads, patches } = pageOf(files, { a: "main" }, { a: "background" });
		threads.renderPage();

		expect(engine.markup()).toBe('<view title="background"><text>background</text></view>');
		expect(patches()).toBe(1);
		expect(engine.made).toBe(3);
	});

	it("makes a list's rows as Lynx asks for them, and keeps them at the handover", () => {
		const row = "<list-item item-key={each}><text>{each}{a}</text></list-item>";
		const files = page(
			`<list>{#each rows as each (each)}${row}{/each}</list>`,
			"let { a, rows } = $props();",
		);
		const main = { a: "!", rows: [1, 2, 3, 4] };
		const { engine, threads } = pageOf(files, main, { a: "?", rows: [2, 3, 4, 5] });
		threads.holdToBackground();
		threads.renderPage();
		const list = engine.find(({ tag }) => tag === "list")?.list;
		const texts = (): unknown[] => {
			return (list?.shown ?? []).map((each) => {
				return each.children[0]?.children.map(({ attributes }) => attributes.get("text")).join("");
			});
		};
		expect(texts()).toEqual(["1!", "2!", "3!", "4!"]);
		list?.scrollTo(0, 2);
		const { made } = engine;
		threads.runFrame();
		threads.releaseToBackground();
		threads.sendNow();

		expect(texts()).toEqual(["2?", "3?"]);
		expect(engine.made).toBe(made);
		list?.scrollTo(2, 2);
		threads.runFrame();
		threads.sendNow();
		expect(texts()).toEqual(["4?", "5?"]);
		expect(threads.reported).toEqual({ background: [], mainThread: [] });
	});

	it("sets reuse-identifier on the elements it draws, a row too", () => {
		const { engine, threads } = pageOf(
			page(
				`<view reuse-identifier="x"></view><list><list-item item-key="k" reuse-identifier="y"></list-item></list>`,
			),
			{},
		);

		threads.renderPage();

		const drawn = (tag: string): unknown => {
			return engine.find((element) => element.tag === tag)?.attributes.get("reuse-identifier");
		};
		expect(drawn("view")).toBe("x");
		expect(drawn("list-item")).toBe("y");
	});

	it("lets go of the rows that left the screen before the handover", async () => {
		const row = "<list-item item-key={each}><text>{each}</text></list-item>";
		const files = page(
			`<list>{#each rows as each (each)}${row}{/each}</list>`,
			"let { rows } = $props();",
		);
		const { engine, threads } = pageOf(files, { rows: [1, 2, 3, 4, 5, 6, 7, 8] });
		threads.holdToBackground();
		threads.renderPage();
		const list = engine.find(({ tag }) => tag === "list");
		list?.list?.scrollTo(0, 1);
		threads.runFrame();
		expect(list?.children).toHaveLength(8);
		threads.releaseToBackground();
		await sent();

		expect(list?.children).toHaveLength(2);
		list?.list?.scrollTo(0, 8);
		expect(list?.list?.shown.map(({ children }) => children[0]?.children[0]?.attributes)).toEqual(
			[1, 2, 3, 4, 5, 6, 7, 8].map((each) => new Map([["text", String(each)]])),
		);
		expect(threads.reported).toEqual({ background: [], mainThread: [] });
	});

	describe("with a list whose rows the background hasn't matched", () => {
		const files = page(
			`<list>
	{#each rows as { id, label, open, inner, star } (id)}
		<list-item item-key={id} class={label}>
			<text ontap={() => ontap?.(label)} {@attach (element) => onrow?.(id, element)}>{label}</text>
			{#if open}<view><text>open</text></view>{/if}
			{#if inner}
				<list>
					{#each inner as each (each)}
						<list-item item-key={each}><text>{each}</text>{#if star}<text>*</text>{/if}</list-item>
					{/each}
				</list>
			{/if}
		</list-item>
	{/each}
</list>`,
			"let { rows, ontap, onrow } = $props();",
		);
		/** The page with two rows on screen, before its handover; `main` is the first frame's rows. */
		const drawnPage = (
			main: readonly RowProps[],
			background: readonly RowProps[] = main,
			others: Record<string, unknown> = {},
		): PageUnderTest => {
			const shown = pageOf(files, { rows: main }, { rows: background, ...others });
			shown.engine.rowsOnScreen = 2;
			shown.threads.holdToBackground();
			shown.threads.renderPage();
			return shown;
		};
		const change = ({ props, threads }: PageUnderTest, rows: readonly RowProps[]): void => {
			props["rows"] = rows;
			flushSync();
			threads.sendNow();
		};

		it("matches the rows on screen as it hears of them, and the others when idle", () => {
			const shown = drawnPage(eightRows({ label: "main" }), eightRows({ label: "background" }));
			const { threads } = shown;
			threads.releaseToBackground();
			expect(texts(shown)).toEqual(["main", "main"]);

			threads.runFrame();
			threads.sendNow();
			expect(texts(shown)).toEqual(["background", "background"]);
			while (threads.runIdle()) {
				threads.sendNow();
			}
			listOf(shown).scrollTo(4, 2);

			expect(texts(shown)).toEqual(["background", "background"]);
			expect(threads.reported).toEqual({ background: [], mainThread: [] });
		});

		it("shows a row as the app changed it, when it comes on screen right after", () => {
			const shown = drawnPage(eightRows({ label: "a" }));
			shown.threads.releaseToBackground();

			change(shown, eightRows({ label: "b" }));
			expect(texts(shown)).toEqual(["b", "b"]);
			listOf(shown).scrollTo(6, 2);

			expect(texts(shown)).toEqual(["b", "b"]);
		});

		it.each<[string, Partial<RowProps>, Partial<RowProps>, string]>([
			["adds an element", {}, { open: true }, "a open"],
			["removes an element", { open: true }, {}, "a"],
			["moves rows of a list in it", { inner: ["x", "y"] }, { inner: ["y", "x"] }, "a y x"],
			["removes a row of a list in it", { inner: ["x", "y"] }, { inner: ["y"] }, "a y"],
			["adds to a row of a list in it", { inner: ["x"] }, { inner: ["x"], star: true }, "a x *"],
			["removes from a row of a list in it", { inner: ["x"], star: true }, { inner: ["x"] }, "a x"],
		])("%s in a row that comes on screen right after", (_, before, after, text) => {
			const shown = drawnPage(eightRows({ label: "a", ...before }));
			shown.threads.releaseToBackground();

			change(shown, eightRows({ label: "a", ...after }));
			expect(texts(shown)).toEqual([text, text]);
			listOf(shown).scrollTo(6, 2);

			expect(texts(shown)).toEqual([text, text]);
			expect(shown.threads.reported).toEqual({ background: [], mainThread: [] });
		});

		it("keeps the rows of a list in a row that left the screen and came back", () => {
			const shown = drawnPage(eightRows({ label: "a", inner: ["x", "y", "z"] }));
			const { engine, threads } = shown;
			threads.releaseToBackground();
			const { made } = engine;
			for (let count = 1; count <= 7; count++) {
				// Down to the last rows, then back to the first.
				listOf(shown).scrollTo(count % 7, 2);
				threads.runFrame();
				threads.sendNow();
			}
			expect(engine.made).toBeGreaterThan(made);
			listOf(shown).shown[0]?.children[1]?.list?.scrollTo(1, 2);

			expect(texts(shown)).toEqual(["a y z", "a x y"]);
			expect(threads.reported).toEqual({ background: [], mainThread: [] });
		});

		it("hears a tap on a row before it has matched it", () => {
			const tapped: string[] = [];
			const ontap = (label: string): void => void tapped.push(label);
			const { engine, threads } = drawnPage(eightRows({ label: "a" }), eightRows({ label: "a" }), {
				ontap,
			});
			threads.releaseToBackground();

			const text = engine.find(({ tag }) => tag === "text");
			if (text === undefined) throw new Error("The page has no text");
			for (const { handlerName, data } of engine.deliver(text, "tap", {})) {
				threads.publishEvent(handlerName, data);
			}

			expect(tapped).toEqual(["a"]);
		});

		it("answers a method of an element in a row before it has matched it", async () => {
			const elements = new Map<unknown, LynxElement>();
			const onrow = (id: unknown, element: LynxElement): void => void elements.set(id, element);
			const { threads } = drawnPage(eightRows({ label: "a" }), eightRows({ label: "a" }), {
				onrow,
			});
			threads.releaseToBackground();

			const answer = elements.get(1)?.invoke("boundingClientRect");
			for (let frame = 0; frame < 3; frame++) {
				await sent();
				threads.runFrame();
			}

			expect(await answer).toEqual({ method: "boundingClientRect", params: {} });
		});

		it("stops matching when the page reloads", () => {
			const shown = drawnPage(eightRows({ label: "a" }));
			shown.threads.releaseToBackground();

			shown.threads.reload();
			while (shown.threads.runIdle()) {
				shown.threads.sendNow();
			}
			change(shown, eightRows({ label: "b" }));

			expect(texts(shown)).toEqual(["b", "b"]);
			expect(shown.threads.reported).toEqual({ background: [], mainThread: [] });
		});

		it("shows what a page without a first frame shows, whatever happens around the handover", async () => {
			const rows = fc.uniqueArray(
				fc.record(
					{
						id: fc.nat(9),
						label: fc.constantFrom("x", "y", "z"),
						open: fc.boolean(),
						inner: fc.uniqueArray(fc.constantFrom("i", "j", "k")),
						star: fc.boolean(),
					},
					{ requiredKeys: ["id", "label"] },
				),
				{ selector: ({ id }) => id, maxLength: 8 },
			);
			const step = fc.oneof(
				fc.record({ kind: fc.constant("change" as const), rows }),
				fc.record({ kind: fc.constant("scroll" as const), first: fc.nat(6) }),
				fc.record({ kind: fc.constantFrom("frame", "idle", "send", "release") }),
			);
			await fc.assert(
				fc.property(
					rows,
					fc.option(rows),
					fc.array(step, { maxLength: 12 }),
					(main, other, steps) => {
						endThreads();
						let current = other ?? main;
						const shown = drawnPage(main, current);
						const { threads } = shown;
						for (const each of steps) {
							if ("rows" in each) {
								current = each.rows;
								shown.props["rows"] = current;
								flushSync();
							} else if ("first" in each) {
								listOf(shown).scrollTo(each.first, 2);
							} else if (each.kind === "frame") {
								threads.runFrame();
							} else if (each.kind === "idle") {
								threads.runIdle();
							} else if (each.kind === "send") {
								threads.sendNow();
							} else {
								threads.releaseToBackground();
							}
						}
						threads.releaseToBackground();
						listOf(shown).scrollTo(0, Infinity);
						threads.runFrame();
						threads.sendNow();
						threads.runFrame();
						threads.sendNow();
						const contents = contentsOf(shown.engine);
						expect(threads.reported).toEqual({ background: [], mainThread: [] });
						endThreads();

						const plain = pageOf(files, {}, { rows: current });
						plain.engine.rowsOnScreen = 2;
						plain.threads.renderPage();
						listOf(plain).scrollTo(0, Infinity);
						expect(contents).toEqual(contentsOf(plain.engine));
					},
				),
				{
					numRuns: 300,
					noDefaultPlugins: true,
					plugins: [fc.defaultReporter({ includeErrorInReport: true })],
				},
			);
		});
	});

	it("shows later changes as any page does", async () => {
		const { engine, props, threads } = pageOf(page("<view><text>{a}</text></view>"), { a: "x" });
		threads.renderPage();
		props["a"] = "y";
		flushSync();
		await sent();

		expect(engine.markup()).toBe("<view><text>y</text></view>");
	});

	it("shows a change made while the background waits with the handover", async () => {
		const { engine, props, threads, patches } = pageOf(page("<text>{a}</text>"), { a: "x" });
		threads.holdToBackground();
		threads.renderPage();
		props["a"] = "y";
		flushSync();
		await sent();
		expect(patches()).toBe(0);
		threads.releaseToBackground();

		expect(engine.markup()).toBe("<text>y</text>");
	});

	it("flushes data the host gave while the background waited as a data update", () => {
		const { props, threads, patches } = pageOf(page("<text>{a}</text>"), { a: "x" });
		threads.holdToBackground();
		threads.renderPage();
		threads.updateData();
		expect(patches()).toBe(0);
		threads.releaseToBackground();

		expect(props["a"]).toBe("x");
		expect(threads.flushes).toEqual([{ triggerDataUpdated: true }]);
	});

	it("mounts in full when the server copy throws, and reports the error", () => {
		const files = page("<text>{a()}</text>");
		const { engine, threads } = pageOf(
			files,
			{
				a: () => {
					throw new Error("only on the main thread");
				},
			},
			{ a: () => "x" },
		);
		threads.renderPage();

		expect(engine.markup()).toBe("<text>x</text>");
		expect(threads.reported.mainThread).toEqual([new Error("only on the main thread")]);
	});

	it("draws no frame when the background's run already threw, and a reload shows the page", () => {
		const { engine, props, threads } = pageOf(
			page("<text>{a()}</text>"),
			{ a: () => "x" },
			{
				a: () => {
					throw new Error("only on the background");
				},
			},
		);
		threads.renderPage();

		expect(engine.markup()).toBe("");
		expect(String(threads.reported.background[0])).toContain("only on the background");

		props["a"] = () => "y";
		threads.reload();
		expect(engine.markup()).toBe("<text>y</text>");
	});

	it("takes the frame off when the handover throws, as nothing on it works", () => {
		const { engine, props, threads } = pageOf(
			page("<view item={a} />"),
			{ a: 1 },
			{ a: 2 },
			{ firstSendThrows: true },
		);
		threads.holdToBackground();
		threads.renderPage();
		expect(engine.markup()).toBe("<view item=1></view>");
		threads.releaseToBackground();

		expect(engine.markup()).toBe("");
		expect(threads.reported.background).toHaveLength(1);

		props["a"] = 3;
		threads.reload();
		expect(engine.markup()).toBe("<view item=3></view>");
	});

	it("keeps the frame's value for one that can't cross, and works", async () => {
		const unsendable = { big: BigInt(1) };
		const { engine, props, threads } = pageOf(
			page("<view item={a} />"),
			{ a: 1 },
			{ a: unsendable },
		);
		threads.renderPage();

		expect(engine.markup()).toBe("<view item=1></view>");
		expect(threads.reported.background).toHaveLength(1);

		props["a"] = 2;
		flushSync();
		await sent();
		expect(engine.markup()).toBe("<view item=2></view>");
	});

	it("gives the main thread an object as it was when set", () => {
		const script = `const box = { n: 1 }; $effect(() => { box.n = 2; });`;
		const { engine, threads } = pageOf(page("<view item={box} />", script), {});
		threads.renderPage();
		expect([...engine.find(({ tag }) => tag === "view")!.attributes]).toEqual([["item", { n: 1 }]]);
	});

	describe("started after the background's script ran", () => {
		const files = page("<view><text>{a}</text></view>");

		it("takes over the frame drawn before it started", async () => {
			const { engine, props, threads, patches } = pageOf(
				files,
				{ a: "main" },
				{ a: "x" },
				{ startsLate: true },
			);
			threads.renderPage();
			expect(engine.markup()).toBe("<view><text>main</text></view>");
			const { made } = engine;
			threads.startBackground();

			expect(engine.markup()).toBe("<view><text>x</text></view>");
			expect(engine.made).toBe(made);
			expect(patches()).toBe(1);

			props["a"] = "y";
			flushSync();
			await sent();
			expect(engine.markup()).toBe("<view><text>y</text></view>");
		});

		it("is started before the engine renders the page", () => {
			const { engine, threads } = pageOf(files, { a: "x" }, { a: "x" }, { startsLate: true });
			threads.startBackground();
			threads.renderPage();

			expect(engine.markup()).toBe("<view><text>x</text></view>");
			expect(threads.background.run.number).toBe(threads.mainThread.runNumber);
		});

		it("shows its page when the host reloaded before it started", async () => {
			const { engine, props, threads } = pageOf(
				files,
				{ a: "main" },
				{ a: "x" },
				{ startsLate: true },
			);
			threads.renderPage();
			threads.reload();
			expect(engine.markup()).toBe("<view><text>main</text></view>");
			threads.startBackground();

			expect(engine.markup()).toBe("<view><text>x</text></view>");
			props["a"] = "y";
			flushSync();
			await sent();
			expect(engine.markup()).toBe("<view><text>y</text></view>");
		});

		it("says the data was updated when the host updated it before it started", () => {
			const { threads } = pageOf(files, { a: "x" }, { a: "x" }, { startsLate: true });
			threads.renderPage();
			threads.updateData();
			threads.startBackground();

			expect(threads.flushes).toContainEqual(expect.objectContaining({ triggerDataUpdated: true }));
		});
	});

	it("runs the handlers of a frame it kept, and binds or unbinds the ones that differ", async () => {
		const files = page(
			`<view {...{ [a]: () => (count += 1) }}><text>{count}</text></view>`,
			"let { a } = $props();\nlet count = $state(0);",
		);
		const { engine, threads } = pageOf(files, { a: "ontap" }, { a: "onlongpress" });
		threads.renderPage();
		const view = engine.find(({ tag }) => tag === "view")!;

		expect(engine.deliver(view, "tap", {})).toEqual([]);
		const [sentEvent] = engine.deliver(view, "longpress", {});
		threads.publishEvent(sentEvent!.handlerName, sentEvent!.data);
		await sent();
		expect(engine.markup()).toBe("<view><text>1</text></view>");
	});

	it("reports misnamed events of a frame that both threads drew alike", () => {
		const { threads, misnamed, patches } = pageOf(
			page("<view bindtap={f}><text onbindtap={f}>a</text></view>", "const f = () => {};"),
			{},
		);
		threads.renderPage();

		expect(patches()).toBe(0);
		expect(misnamed).toEqual([
			"<view bindtap> hears nothing: write ontap.",
			"<text onbindtap> hears nothing: write ontap.",
		]);
	});

	it("runs the handler of a tap on the first frame, sent before the page started", async () => {
		const files = page(
			`<view ontap={() => (count += 1)}><text>{count}</text></view>`,
			"let count = $state(0);",
		);
		const { engine, threads } = pageOf(files, {}, {}, { startsLate: true });
		threads.renderPage();
		const view = engine.find(({ tag }) => tag === "view")!;
		for (const { handlerName, data } of engine.deliver(view, "tap", {})) {
			threads.publishEvent(handlerName, data);
		}
		threads.startBackground();
		await sent();

		expect(engine.markup()).toBe("<view><text>1</text></view>");
	});

	it("answers a call made while the background waits, and rejects it when the view is destroyed", async () => {
		const asked: Promise<unknown>[] = [];
		const a = (element: LynxElement): void => {
			asked.push(settled(element.invoke("boundingClientRect")));
		};
		const files = page("<view {@attach a}></view>");
		const answered = pageOf(files, { a });
		answered.threads.renderPage();
		answered.threads.runFrame();
		answered.threads.runFrame();
		expect(await asked[0]).toEqual({ value: { method: "boundingClientRect", params: {} } });
		endThreads();

		const { threads } = pageOf(files, { a });
		threads.destroy();
		expect(await asked[1]).toEqual({
			error: new Error("The page is gone: the call can't be answered."),
		});
	});

	it("reloads while the background waits: the frame stays until the new run's patch", () => {
		const { engine, props, threads } = pageOf(page("<view><text>{a}</text></view>"), { a: "x" });
		threads.holdToBackground();
		threads.renderPage();
		threads.reloadMainThread();
		expect(engine.markup()).toBe("<view><text>x</text></view>");
		props["a"] = "y";
		threads.reloadBackground();
		expect(engine.markup()).toBe("<view><text>y</text></view>");
		threads.releaseToBackground();

		expect(engine.markup()).toBe("<view><text>y</text></view>");
		expect(threads.reported).toEqual({ background: [], mainThread: [] });
	});

	it("reloads after the handover as any page does", () => {
		const { engine, props, threads } = pageOf(page("<view><text>{a}</text></view>"), { a: "x" });
		threads.renderPage();
		props["a"] = "y";
		threads.reload();

		expect(engine.markup()).toBe("<view><text>y</text></view>");
		expect(threads.reported).toEqual({ background: [], mainThread: [] });
	});

	describe("with a <svelte:boundary>", () => {
		const script = `let { a } = $props();
			const check = () => { if (a === "bad") throw new Error("planned"); return a; };`;
		const failed = "{#snippet failed(error)}<text>failed: {error.message}</text>{/snippet}";
		const files = page(
			`<view><text>b</text><svelte:boundary><text>{check()}</text>${failed}</svelte:boundary></view>`,
			script,
		);

		it("draws its failed snippet, as the background does, and sends nothing", () => {
			const { engine, threads, patches } = pageOf(files, { a: "bad" });
			threads.holdToBackground();
			threads.renderPage();
			const frame = "<view><text>b</text><text>failed: planned</text></view>";
			expect(engine.markup()).toBe(frame);

			threads.releaseToBackground();
			expect(engine.markup()).toBe(frame);
			expect(patches()).toBe(0);
			expect(threads.reported).toEqual({ background: [], mainThread: [] });
		});

		it("puts the content in place when only the main thread's failed", () => {
			const { engine, threads } = pageOf(files, { a: "bad" }, { a: "good" });
			threads.renderPage();
			expect(engine.markup()).toBe("<view><text>b</text><text>good</text></view>");
		});
	});

	describe("with Svelte's experimental async", () => {
		const script = `const late = new Promise((resolve) => setTimeout(() => resolve("L"), 5));`;
		const frameThenPage = async (markup: string): Promise<string[]> => {
			const shown: string[] = [];
			await inAsyncMode(async () => {
				const { engine, threads } = pageOf(page(markup, script), {}, {}, { async: true });
				threads.holdToBackground();
				threads.renderPage();
				shown.push(engine.markup());
				threads.releaseToBackground();
				shown.push(engine.markup());
				await expect.poll(() => engine.markup()).toContain("L");
				shown.push(engine.markup());
				expect(threads.reported).toEqual({ background: [], mainThread: [] });
			});
			return shown;
		};

		it("draws no frame of a page that awaits, and shows it once it has what it awaits", async () => {
			const content = "<view><text>b</text><text>L</text></view>";
			expect(await frameThenPage("<view><text>b</text><text>{await late}</text></view>")).toEqual([
				"",
				"",
				content,
			]);
		});

		it("doesn't take an await for a failure of the boundary around it", async () => {
			const failed = "{#snippet failed()}<text>failed</text>{/snippet}";
			const boundary = `<svelte:boundary><text>{await late}</text>${failed}</svelte:boundary>`;
			expect(await frameThenPage(`<view>${boundary}</view>`)).toEqual([
				"",
				"",
				"<view><text>L</text></view>",
			]);
		});

		it("draws a boundary's pending snippet until then", async () => {
			const pending = "{#snippet pending()}<text>wait</text>{/snippet}";
			const boundary = `<svelte:boundary><text>{await late}</text>${pending}</svelte:boundary>`;
			const waiting = "<view><text>b</text><text>wait</text></view>";
			expect(await frameThenPage(`<view><text>b</text>${boundary}</view>`)).toEqual([
				waiting,
				waiting,
				"<view><text>b</text><text>L</text></view>",
			]);
		});
	});
});
