// The page's life on both threads: starting, reloading, ending, and the calls between them.

import { afterEach, describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";

import type { ElementNode } from "../../src/elements/element-node.bts.ts";
import { compiled } from "../kit/kit-compile.ts";
import { TestEngine } from "../kit/kit-engine.ts";
import { reactiveProps } from "../kit/kit-props.svelte.ts";
import { settled } from "../kit/kit-settled.ts";
import { endThreads, joinThreads } from "../kit/kit-threads.ts";
import type { Threads } from "../kit/kit-threads.ts";

afterEach(endThreads);

/** Shows its mount's number, then `note`. */
const App = compiled(
	{
		"Page.svelte": `<script>
	let { hooks, note } = $props();
	const mount = hooks.mount();
	$effect(() => () => hooks.unmount(mount));
</script>
{#if !hooks.emptyAt.includes(mount)}
	<text {@attach hooks.hold}>m{mount}{note}</text>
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
	/** The last mount's text element. */
	element(): ElementNode;
	/** Changes what the page shows after its mount's number. */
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
	let nextMount = 0;
	let held: ElementNode | undefined;
	const hooks = {
		emptyAt,
		mount() {
			const mount = nextMount++;
			if (throwsAt.includes(mount)) throw new Error(`mount ${mount} threw`);
			mounts.mounted++;
			return mount;
		},
		unmount(mount: number) {
			mounts.unmounted++;
			if (throwsOnUnmountAt.includes(mount)) throw new Error(`mount ${mount} threw as it ended`);
		},
		hold(element: ElementNode) {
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

	it("shows nothing of a mount that throws, then or after", () => {
		const { engine, threads } = start({ throwsAt: [0] });

		threads.renderPage();
		threads.updateData();

		expect(threads.reported.background).toHaveLength(1);
		expect(engine.markup()).toBe("");
	});

	it("shows nothing of a mount whose first patch can't be sent", () => {
		const { engine, mounts, threads } = start({ firstSendThrows: true });

		threads.renderPage();
		expect(engine.markup()).toBe("");
		threads.destroy();

		expect(threads.reported.background).toHaveLength(1);
		expect(mounts).toEqual({ mounted: 1, unmounted: 1 });
	});
});

describe("reload", () => {
	it("shows the new mount in place of the old one", () => {
		const { engine, mounts, threads } = start();
		threads.renderPage();

		threads.reload();

		expect(mounts).toEqual({ mounted: 2, unmounted: 1 });
		expect(engine.markup()).toBe("<text>m1</text>");
	});

	it("keeps the old screen until the new mount's first patch, and drops the old one's", () => {
		const { engine, note, threads } = start();
		threads.renderPage();

		threads.reloadMainThread();
		note(" late");
		threads.sendNow();

		expect(engine.markup()).toBe("<text>m0</text>");
	});

	it("keeps the old screen when the new mount throws, and shows the one after", () => {
		const { engine, threads } = start({ throwsAt: [1] });
		threads.renderPage();

		threads.reload();
		expect(threads.reported.background).toHaveLength(1);
		expect(engine.markup()).toBe("<text>m0</text>");

		threads.reload();
		expect(engine.markup()).toBe("<text>m2</text>");
	});

	it("shows the last mount when another reload overtakes the first", () => {
		const { engine, threads } = start();
		threads.renderPage();

		threads.reloadMainThread();
		threads.reloadMainThread();
		threads.reloadBackground();
		threads.reloadBackground();

		expect(engine.markup()).toBe("<text>m2</text>");
	});

	it("takes the old screen off for a mount that shows nothing", () => {
		const { engine, threads } = start({ emptyAt: [1] });
		threads.renderPage();

		threads.reload();

		expect(engine.markup()).toBe("");
	});

	it("shows the new mount's changes when the old one still had some to send", async () => {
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

describe("a mount that throws as it ends", () => {
	it("is reported once at a reload, and the new mount starts", async () => {
		const { engine, threads } = start({ throwsOnUnmountAt: [0] });
		threads.renderPage();

		threads.reload();
		await microtasks();

		expect(threads.reported.background.map(String)).toEqual(["Error: mount 0 threw as it ended"]);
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

	it("refuses a second page while one runs", () => {
		start();

		const { threads } = start();

		expect(threads.reported.background).toHaveLength(1);
		expect(threads.reported.mainThread).toHaveLength(1);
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

	it("rejects when its mount ends, and the main thread answers nothing of that mount", async () => {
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
});
