import { describe, expect, it } from "@rstest/core";

import { drawnPage, pageOf } from "../helpers/app-page.ts";
import type { AppPage } from "../helpers/app-page.ts";
import type { AnimationOptions, ElementAnimation, LynxElement } from "../helpers/compile.ts";
import type { TestAnimation } from "../helpers/engine.ts";

const MOVE = [{ marginLeft: "0px" }, { marginLeft: "9px" }];

const BOX = `{#if shown}<view id="x" bind:this={box} {@attach (node) => log(node)}></view>{/if}`;

interface AnimatedPage {
	readonly page: AppPage;
	readonly box: LynxElement;
}

function animatedPage(markup: string = BOX, script = ""): AnimatedPage {
	const nodes: LynxElement[] = [];
	const page = pageOf(markup, `let box;\n${script}`, {
		log: (node: LynxElement) => nodes.push(node),
	});
	return { page, box: nodes[0]! };
}

/** How `finished` ended, once it has. */
function endOf(animation: ElementAnimation): string[] {
	const ends: string[] = [];
	animation.finished.then(
		() => ends.push("finished"),
		(error: unknown) => ends.push(String(error)),
	);
	return ends;
}

/** What animates the element, by name. */
function shownOn(page: AppPage, id = "x"): Record<string, TestAnimation["state"]> {
	const entries = [...page.byId(id).animations].map(([name, { state }]) => [name, state] as const);
	return Object.fromEntries(entries);
}

describe("An element's animation", () => {
	it("starts with the options' defaults, and takes a number for the duration", async () => {
		const { page, box } = animatedPage();
		const { id } = box.animate(MOVE, 200);
		await page.answered();

		expect(page.byId("x").animations.get(id)).toMatchObject({
			keyframes: { "0%": { "margin-left": "0px" }, "100%": { "margin-left": "9px" } },
			timing: { duration: 200, delay: 0, iterations: 1, easing: "linear", fill: "none" },
		});
		expect(page.byId("x").attributes.get("flatten")).toBe(false);
	});

	it("takes no time without options", async () => {
		const { page, box } = animatedPage();
		const ends = endOf(box.animate(MOVE));
		await page.answered();
		page.heard();
		await page.answered();
		expect(ends).toEqual(["finished"]);
	});

	it("is finished when Lynx says so, for this one alone", async () => {
		const { page, box } = animatedPage();
		const [one, two] = [box.animate(MOVE, 200), box.animate(MOVE, 200)];
		const [first, second] = [endOf(one), endOf(two)];
		await page.answered();
		expect([first, second]).toEqual([[], []]);

		page.engine.endAnimation(page.byId("x"), one.id);
		await page.answered();
		expect([first, second]).toEqual([["finished"], []]);
	});

	it("leaves the app its own listeners of the end", async () => {
		const { page, box } = animatedPage(
			`<view id="x" {@attach (node) => log(node)} main-thread:onanimationend={shown ? heard : null} onanimationend={() => log("background")}></view>`,
			`const heard = (event) => { "main thread"; event.target.setAttribute("title", event.params.animation_name); };`,
		);
		const animation = box.animate(MOVE, 200);
		const end = endOf(animation);
		await page.answered();
		page.engine.endAnimation(page.byId("x"), animation.id);
		await page.answered();

		expect(page.title("x")).toBe(animation.id);
		expect(page.engine.ownEvents).toHaveLength(1);
		expect(end).toEqual(["finished"]);

		page.update({ shown: false });
		const later = box.animate(MOVE, 200);
		const laterEnd = endOf(later);
		await page.answered();
		page.engine.endAnimation(page.byId("x"), later.id);
		await page.answered();
		expect(page.title("x")).toBe(animation.id);
		expect(laterEnd).toEqual(["finished"]);
	});

	it("isn't ended by the end of one inside its element", async () => {
		const { page, box } = animatedPage(
			`<view id="x" {@attach (node) => log(node)}><view id="in"></view></view>`,
		);
		const end = endOf(box.animate(MOVE, 200));
		await page.answered();
		page.byId("in").animations.set("own", {
			state: "running",
			keyframes: {},
			timing: {
				duration: 10,
				delay: 0,
				iterations: 1,
				direction: "normal",
				easing: "linear",
				fill: "none",
				"play-state": "running",
			},
		});
		page.engine.endAnimation(page.byId("in"), "own");
		await page.answered();
		expect(end).toEqual([]);
	});

	it("pauses and plays", async () => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, 200);
		animation.pause();
		await page.answered();
		expect(shownOn(page)).toEqual({ [animation.id]: "paused" });
		animation.play();
		await page.answered();
		expect(shownOn(page)).toEqual({ [animation.id]: "running" });
	});

	it.each([false, true])("ends alone when canceled, paused: %s", async (isPaused) => {
		const { page, box } = animatedPage();
		const [one, two] = [box.animate(MOVE, { duration: 200, fill: "both" }), box.animate(MOVE, 200)];
		const end = endOf(one);
		if (isPaused) {
			one.pause();
		}
		await page.answered();
		one.cancel();
		await page.answered();

		expect(end).toEqual(["AbortError: The animation was canceled."]);
		expect(shownOn(page)).toEqual({ [two.id]: "running" });
	});

	it.each(["forwards", "both"] as const)(
		"loses what fill %s shows when canceled after the end",
		async (fill) => {
			const { page, box } = animatedPage();
			const animation = box.animate(MOVE, { duration: 200, fill });
			const end = endOf(animation);
			await page.answered();
			animation.finish();
			await page.answered();
			expect(shownOn(page)).toEqual({ [animation.id]: "ended" });

			animation.cancel();
			await page.answered();
			expect(shownOn(page)).toEqual({});
			expect(end).toEqual(["finished"]);
		},
	);

	it("does nothing more once it has ended", async () => {
		const { page, box } = animatedPage();
		const [ended, canceled] = [box.animate(MOVE, 200), box.animate(MOVE, 200)];
		await page.answered();
		page.engine.endAnimation(page.byId("x"), ended.id);
		canceled.cancel();
		await page.answered();
		const { length } = page.engine.animated;

		ended.play();
		ended.pause();
		ended.finish();
		ended.cancel();
		canceled.play();
		canceled.pause();
		canceled.finish();
		canceled.cancel();
		await page.answered();
		expect(page.engine.animated).toHaveLength(length);
	});

	const ENDS: [AnimationOptions, string][] = [
		[{}, "normal"],
		[{ direction: "reverse" }, "reverse"],
		[{ direction: "alternate" }, "normal"],
		[{ direction: "alternate", iterations: 2 }, "reverse"],
		[{ direction: "alternate-reverse" }, "reverse"],
		[{ direction: "alternate-reverse", iterations: 2 }, "normal"],
	];

	it.each(ENDS)("finishes %j at the keyframe it ends with", async (options, direction) => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, { duration: 200, fill: "both", delay: 50, ...options });
		const end = endOf(animation);
		await page.answered();
		animation.finish();
		await page.answered();

		expect(page.byId("x").animations.get(animation.id)).toMatchObject({
			state: "ended",
			timing: { direction, iterations: 1, delay: 0, fill: "both" },
		});
		expect(end).toEqual(["finished"]);
	});

	it("is finished when it was paused, of which Lynx tells nothing", async () => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, { duration: 200, fill: "forwards" });
		const end = endOf(animation);
		animation.pause();
		await page.answered();
		animation.finish();
		await page.answered();
		expect(shownOn(page)).toEqual({ [animation.id]: "ended" });
		expect(end).toEqual(["finished"]);
	});

	it("runs forever, and then has no end to finish at", async () => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, { duration: 200, iterations: Infinity });
		await page.answered();
		expect(page.byId("x").animations.get(animation.id)?.timing.iterations).toBe("infinite");
		expect(() => animation.finish()).toThrow("runs forever");
	});

	it("is canceled when Lynx cancels it, and when its element leaves", async () => {
		const { page, box } = animatedPage();
		const [one, two] = [box.animate(MOVE, 200), box.animate(MOVE, 200)];
		const [first, second] = [endOf(one), endOf(two)];
		await page.answered();
		page.engine.endAnimation(page.byId("x"), one.id, "animationcancel");
		await page.answered();
		expect([first, second]).toEqual([["AbortError: Lynx canceled the animation."], []]);

		page.update({ shown: false });
		await page.answered();
		expect(second).toEqual([expect.stringContaining("AbortError: The animation's element left")]);
		expect(page.errors).toEqual([]);
	});

	it("is refused for an element that isn't on the page", async () => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, 200);
		await page.answered();
		page.update({ shown: false });
		await page.answered();
		animation.cancel();
		await page.answered();

		expect(() => box.animate(MOVE, 200)).toThrow("animate: <view> isn't on the page.");
		expect(page.errors).toEqual([]);
	});

	it("starts on an element in another before the first frame is taken over", async () => {
		const nodes: LynxElement[] = [];
		const page = drawnPage(`<view><view>${BOX}</view></view>`, "let box;", {
			log: (node: LynxElement) => nodes.push(node),
		});
		const { id } = nodes[0]!.animate(MOVE, 200);
		await page.takenOver();
		expect(shownOn(page)).toEqual({ [id]: "running" });
	});

	it("that starts or is canceled before the first frame is taken over goes to its element", async () => {
		const nodes: LynxElement[] = [];
		const page = drawnPage(BOX, "let box;", { log: (node: LynxElement) => nodes.push(node) });
		const [kept, canceled] = [nodes[0]!.animate(MOVE, 200), nodes[0]!.animate(MOVE, 200)];
		canceled.cancel();
		await page.takenOver();

		expect(shownOn(page)).toEqual({ [kept.id]: "running" });
		expect(page.errors).toEqual([]);
	});
});

/** Runs frames until the rows Lynx asked for are made and what waits for their layout has run. */
async function frames(page: AppPage): Promise<void> {
	for (let count = 0; count < 4; count++) {
		page.threads.runFrame();
		await page.answered();
	}
}

describe("A row's animation", () => {
	const LIST = `{#if rows.length > 0}<list>{#each rows as row (row)}<list-item item-key={row}><view id={row} {@attach (node) => log(node)}></view></list-item>{/each}</list>{/if}`;

	/** A list that gets `rows`, of which Lynx asks for the first; each is animated as it comes. */
	async function animatedRows(
		started: (animation: ElementAnimation) => void = () => {},
	): Promise<{ readonly page: AppPage; readonly ends: string[][] }> {
		const ends: string[][] = [];
		const page = pageOf(LIST, "", {
			rows: [],
			log(node: LynxElement) {
				const animation = node.animate(MOVE, 200);
				ends.push(endOf(animation));
				started(animation);
			},
		});
		page.engine.rowsOnScreen = 1;
		return { page, ends };
	}

	it("starts in a row on screen, and is refused in one that isn't", async () => {
		const { page, ends } = await animatedRows();
		page.update({ rows: ["a", "b", "c"] });
		await frames(page);

		expect(Object.values(shownOn(page, "a"))).toEqual(["running"]);
		const refused = [expect.stringContaining("in a list row that isn't near the screen")];
		expect(ends).toEqual([[], refused, refused]);
		expect(page.errors).toEqual([]);
	});

	it("doesn't run when it is canceled before its row is made", async () => {
		const { page } = await animatedRows((animation) => animation.cancel());
		page.update({ rows: ["a"] });
		await frames(page);
		expect(shownOn(page, "a")).toEqual({});
		expect(page.engine.animated).toHaveLength(2);
	});

	it("doesn't run when it is canceled after its row is made and before its layout", async () => {
		const started: ElementAnimation[] = [];
		const { page, ends } = await animatedRows((animation) => started.push(animation));
		page.update({ rows: ["a"] });
		await page.answered();
		expect(page.byId("a").parent).toBeDefined();
		started[0]?.cancel();
		await frames(page);
		expect(shownOn(page, "a")).toEqual({});
		expect(ends).toEqual([["AbortError: The animation was canceled."]]);
	});

	it("is controlled at once when it runs", async () => {
		const started: ElementAnimation[] = [];
		const { page } = await animatedRows((animation) => started.push(animation));
		page.update({ rows: ["a"] });
		await frames(page);
		started[0]?.pause();
		await page.answered();
		expect(Object.values(shownOn(page, "a"))).toEqual(["paused"]);
	});
});

describe("A main-thread function's animation", () => {
	it("runs, is heard and is canceled as the background's", async () => {
		const { page, box } = animatedPage(
			`<view id="x" main-thread:ref={ref} main-thread:ontap={go} main-thread:onlongpress={stop} {@attach (node) => log(node)}></view>`,
			`const ref = mainThreadRef(null);
			const running = mainThreadRef([]);
			const go = () => {
				"main thread";
				const one = ref.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 50, iterations: Infinity });
				const two = ref.current.animate([{ opacity: 0 }, { opacity: 1 }], 50);
				one.finished.catch((error) => ref.current.setAttribute("title", error.name));
				two.finished.then(() => ref.current.setAttribute("label", "finished"));
				running.current.push(one, two);
			};
			const stop = () => { "main thread"; running.current[0].cancel(); };`,
		);
		const { length } = page.threads.flushes;
		page.tap("x");
		await Promise.resolve();
		expect(page.threads.flushes).toHaveLength(length + 1);
		const own = box.animate(MOVE, 200);
		await page.answered();
		const two = "main-thread-2";
		expect(Object.keys(shownOn(page))).toHaveLength(3);
		expect(page.byId("x").animations.get(two)?.timing).toMatchObject({ duration: 50 });

		page.engine.endAnimation(page.byId("x"), two);
		page.engine.deliver(page.byId("x"), "longpress", {});
		await page.answered();
		expect(page.byId("x").attributes.get("label")).toBe("finished");
		expect(page.title("x")).toBe("AbortError");
		expect(shownOn(page)).toEqual({ [own.id]: "running" });
		expect(page.errors).toEqual([]);
	});
});
