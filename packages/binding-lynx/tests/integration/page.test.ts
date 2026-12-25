// The page's life on both threads: starting, reloading, ending, and the calls between them.

import { describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";

import { compiled } from "../helpers/compile.ts";
import type { LynxElement } from "../helpers/compile.ts";
import { TestEngine } from "../helpers/engine.ts";
import { reactiveProps } from "../helpers/props.svelte.ts";
import { settled } from "../helpers/settled.ts";
import { joinThreads } from "../helpers/threads.ts";
import type { Threads } from "../helpers/threads.ts";

/** Shows its run's number, then `note`. */
const App = compiled(
	{
		"Page.svelte": `<script>
	let { hooks, note } = $props();
	const run = hooks.run();
	$effect(() => () => hooks.unmount(run));
</script>
{#if !hooks.emptyAt.includes(run)}
	<text {@attach hooks.hold}>m{run}{note}</text>
{/if}`,
	},
	"client",
);

/** The mounts at which something goes wrong, by number. */
interface Faults {
	readonly throwsAt?: readonly number[];
	/** Shows nothing. */
	readonly emptyAt?: readonly number[];
	readonly throwsOnUnmountAt?: readonly number[];
	readonly firstSendThrows?: boolean;
}

interface StartedPage {
	readonly threads: Threads;
	readonly engine: TestEngine;
	/** How many mounts began and ended. */
	readonly mounts: { mounted: number; unmounted: number };
	/** How many patches the background sent. */
	patches(): number;
	/** The last run's text element. */
	element(): LynxElement;
	/** Changes what the page shows after its run's number. */
	note(text: string): void;
}

function start({
	throwsAt = [],
	emptyAt = [],
	throwsOnUnmountAt = [],
	firstSendThrows = false,
}: Faults = {}): StartedPage {
	const engine = new TestEngine();
	const mounts = { mounted: 0, unmounted: 0 };
	let nextRun = 0;
	let held: LynxElement | undefined;
	const hooks = {
		emptyAt,
		run() {
			const run = nextRun++;
			if (throwsAt.includes(run)) throw new Error(`run ${run} threw`);
			mounts.mounted++;
			return run;
		},
		unmount(run: number) {
			mounts.unmounted++;
			if (throwsOnUnmountAt.includes(run)) throw new Error(`run ${run} threw as it ended`);
		},
		hold(element: LynxElement) {
			held = element;
		},
	};
	const props = reactiveProps<Record<string, unknown>>({ hooks, note: "" });

	let sendThrows = firstSendThrows;
	let patches = 0;
	const threads = joinThreads({
		engine,
		App,
		props,
		send(params, deliver) {
			if (sendThrows) {
				sendThrows = false;
				throw new Error("sending the first patch threw");
			}
			patches++;
			deliver(params);
		},
	});

	return {
		threads,
		engine,
		mounts,
		patches: () => patches,
		element: () => held!,
		note(text) {
			props["note"] = text;
			flushSync();
		},
	};
}

/** How many calls the main thread answered. */
function replies({ toBackground }: Threads): number {
	return toBackground.filter(({ t }) => t === "reply").length;
}

/** Lets microtasks run: a change goes out after Svelte's batch, a teardown's error is a rejection. */
const microtasks = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("start", () => {
	it("shows nothing until the engine renders", () => {
		const { engine, threads } = start();
		expect(engine.markup()).toBe("");

		threads.renderPage();

		expect(engine.markup()).toBe("<text>m0</text>");
	});

	it("shows nothing of a run that throws, then or after", () => {
		const { engine, threads } = start({ throwsAt: [0] });

		threads.renderPage();
		threads.updateData();

		expect(threads.reported.background).toHaveLength(1);
		expect(engine.markup()).toBe("");
	});

	it("shows nothing of a run whose first patch can't be sent", () => {
		const { engine, mounts, threads } = start({ firstSendThrows: true });

		threads.renderPage();
		expect(engine.markup()).toBe("");
		threads.destroy();

		expect(threads.reported.background).toHaveLength(1);
		expect(mounts).toEqual({ mounted: 1, unmounted: 1 });
	});
});

describe("reload", () => {
	it("shows the new run in place of the old one", () => {
		const { engine, mounts, threads } = start();
		threads.renderPage();

		threads.reload();

		expect(mounts).toEqual({ mounted: 2, unmounted: 1 });
		expect(engine.markup()).toBe("<text>m1</text>");
	});

	it("keeps the old screen until the new run's first patch, and drops the old one's", () => {
		const { engine, note, threads } = start();
		threads.renderPage();

		threads.reloadMainThread();
		note(" late");
		threads.sendNow();

		expect(engine.markup()).toBe("<text>m0</text>");
	});

	it("keeps the old screen when the new run throws, and shows the one after", () => {
		const { engine, threads } = start({ throwsAt: [1] });
		threads.renderPage();

		threads.reload();
		expect(threads.reported.background).toHaveLength(1);
		expect(engine.markup()).toBe("<text>m0</text>");

		threads.reload();
		expect(engine.markup()).toBe("<text>m2</text>");
	});

	it("shows the last run when another reload overtakes the first", () => {
		const { engine, threads } = start();
		threads.renderPage();

		threads.reloadMainThread();
		threads.reloadMainThread();
		threads.reloadBackground();
		threads.reloadBackground();

		expect(engine.markup()).toBe("<text>m2</text>");
	});

	it("takes the old screen off for a run that shows nothing", () => {
		const { engine, threads } = start({ emptyAt: [1] });
		threads.renderPage();

		threads.reload();

		expect(engine.markup()).toBe("");
	});

	it("shows the new run's changes when the old one still had some to send", async () => {
		const { engine, note, threads } = start();
		threads.renderPage();

		note(" old");
		threads.reload();
		note(" new");
		await microtasks();
		expect(engine.markup()).toBe("<text>m1 new</text>");

		note(" later");
		await microtasks();
		expect(engine.markup()).toBe("<text>m1 later</text>");
	});
});

describe("a tap on a first frame that a reload has replaced, before the new run shows", () => {
	it("runs no handler of the new run", async () => {
		const files = {
			"Page.svelte": `<script module>
	let mounts = 0;
</script>
<script>
	let { log } = $props();
	const isFirst = mounts++ === 0;
</script>
{#if isFirst}<view id="x" ontap={() => log("x")} />{/if}
<view id="y" ontap={() => log("y")} />`,
		};
		const engine = new TestEngine();
		const log: unknown[] = [];
		const held: (() => void)[] = [];
		const threads = joinThreads({
			engine,
			App: compiled(files, "client", { asBuilt: true }),
			props: { log: (id: unknown) => log.push(id) },
			ServerApp: compiled(files, "server", { asBuilt: true }),
			send(params, deliver) {
				held.push(() => deliver(params));
			},
		});
		const tap = (id: string): void => {
			const element = engine.find((each) => each.id === id);
			if (element === undefined) throw new Error(`No element has the id ${id}.`);
			for (const { handlerName, data } of engine.deliver(element, "tap", {})) {
				threads.publishEvent(handlerName, data);
			}
		};
		threads.holdToBackground();
		threads.renderPage();

		threads.reload();
		tap("x");
		expect(log).toEqual([]);

		for (const deliver of held) {
			deliver();
		}
		tap("y");
		expect(log).toEqual(["y"]);
		expect(threads.reported).toEqual({ background: [], mainThread: [] });
	});
});

describe("a run that throws as it ends", () => {
	it("is reported once at a reload, and the new run starts", async () => {
		const { engine, threads } = start({ throwsOnUnmountAt: [0] });
		threads.renderPage();

		threads.reload();
		await microtasks();

		expect(threads.reported.background.map(String)).toEqual(["Error: run 0 threw as it ended"]);
		expect(engine.markup()).toBe("<text>m1</text>");
	});

	it("is reported once when the page is destroyed, and the page still ends", async () => {
		const { engine, threads } = start({ throwsOnUnmountAt: [0] });
		threads.renderPage();

		threads.destroy();
		threads.updateData();
		await microtasks();

		expect(threads.reported.background).toHaveLength(1);
		expect(engine.markup()).toBe("");
	});
});

describe("new data for the page", () => {
	it("flushes the patch that shows it as a data update, and no other", () => {
		const { note, threads } = start();
		threads.renderPage();
		note(" tap");
		threads.sendNow();

		threads.updateData();

		expect(threads.flushes.at(-2)).toEqual({});
		expect(threads.flushes.at(-1)).toEqual({ triggerDataUpdated: true });
	});

	it("is flagged once when it came while the first patch was on its way", () => {
		const { threads } = start();

		threads.updateData();
		threads.renderPage();

		expect(threads.flushes.filter((options) => "triggerDataUpdated" in options)).toHaveLength(1);
	});
});

describe("what the engine calls", () => {
	it.each(["getPageData", "processData"])(
		"finds %s, which leaves the host's data as it is",
		(name) => {
			// Boundary: the page set the global to a function.
			const called = start().threads.global(name) as (data: object) => unknown;

			expect(called({ a: 1 })).toBeNull();
		},
	);

	it("flushes for new global props until the page is destroyed", () => {
		const { threads } = start();
		threads.renderPage();
		const rendered = threads.flushes.length;

		threads.updateGlobalProps();
		expect(threads.flushes).toHaveLength(rendered + 1);

		threads.destroy();
		threads.updateGlobalProps();
		expect(threads.flushes).toHaveLength(rendered + 1);
	});
});

describe("a main-thread error", () => {
	it.each(["reload", "destroy"] as const)("is reported to Lynx at a %s", (step) => {
		const { engine, threads } = start();
		threads.renderPage();
		engine.__RemoveElement = () => {
			throw new Error("removing threw");
		};

		threads[step]();

		expect(threads.reported.mainThread.map(String)).toEqual(["Error: removing threw"]);
	});
});

describe("a view", () => {
	it("starts a new page after the old one is destroyed", () => {
		start().threads.destroy();

		const { engine, threads } = start();
		threads.renderPage();

		expect(engine.markup()).toBe("<text>m0</text>");
		expect(threads.reported.background).toEqual([]);
	});

	it("refuses a second page while one runs, and the first goes on", async () => {
		const first = start();
		first.threads.renderPage();

		const second = start();
		second.threads.renderPage();
		first.note("!");
		await microtasks();

		expect(second.threads.reported.background).toHaveLength(1);
		expect(second.threads.reported.mainThread).toHaveLength(1);
		expect(second.mounts.mounted).toBe(0);
		expect(second.threads.toBackground).toEqual([]);
		expect(first.engine.markup()).toBe("<text>m0!</text>");
	});
});

describe("the background's changes", () => {
	it("go in one patch after the batch that made them", async () => {
		const { engine, note, patches, threads } = start();
		threads.renderPage();
		const first = patches();

		note(" a");
		note(" b");
		expect(patches()).toBe(first);
		await microtasks();

		expect(patches()).toBe(first + 1);
		expect(engine.markup()).toBe("<text>m0 b</text>");
	});
});

describe("a call of the main thread", () => {
	it("is answered after the flush, or two frames later for a UI method", async () => {
		const { element, threads } = start();
		threads.renderPage();

		const style = element().getComputedStyleProperty("color");
		threads.sendNow();
		expect(replies(threads)).toBe(1);
		expect(await style).toBe("");

		const focused = element().invoke("focus");
		threads.sendNow();
		threads.runFrame();
		expect(replies(threads)).toBe(1);
		threads.runFrame();
		expect(await focused).toEqual({ method: "focus", params: {} });
	});

	it("rejects with what the main thread threw", async () => {
		const { element, engine, threads } = start();
		threads.renderPage();
		engine.__QuerySelector = () => {
			throw new RangeError("bad selector");
		};

		const answer = settled(element().querySelector("."));
		threads.sendNow();

		expect(await answer).toMatchObject({ error: { name: "RangeError", message: "bad selector" } });
	});

	it("rejects when its run ends, and the main thread answers nothing of that run", async () => {
		const { element, threads } = start();
		threads.renderPage();
		const answer = settled(element().invoke("focus"));
		threads.sendNow();

		threads.reload();
		threads.runFrame();
		threads.runFrame();

		expect(await answer).toMatchObject({
			error: { message: "The page is gone: the call can't be answered." },
		});
		expect(replies(threads)).toBe(0);
	});

	it("is not answered when its run ends before Lynx answers", async () => {
		const { element, engine, threads } = start();
		threads.renderPage();
		const answer = settled(element().invoke("focus"));
		threads.sendNow();
		threads.runFrame();
		threads.runFrame();
		expect(engine.invoked).toHaveLength(1);

		threads.reload();
		await microtasks();

		expect(replies(threads)).toBe(0);
		expect(await answer).toHaveProperty("error");
	});
});
