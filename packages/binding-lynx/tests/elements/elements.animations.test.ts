import { afterEach, describe, expect, it } from "@rstest/core";

import type { ElementAnimation } from "../../src/elements/animation.ts";
import type { ElementNode } from "../../src/elements/element-node.bts.ts";
import { lynxKeyframes, lynxTiming } from "../../src/elements/keyframes.ts";
import type { AnimationOptions } from "../../src/elements/keyframes.ts";
import type { TestAnimation } from "../kit/kit-engine.ts";
import { answered, callsPage, drawnPage, takenOver } from "../kit/kit-functions-page.ts";
import type { FunctionsPage } from "../kit/kit-functions-page.ts";
import { endThreads } from "../kit/kit-threads.ts";

afterEach(endThreads);

const MOVE = [{ marginLeft: "0px" }, { marginLeft: "9px" }];

const BOX = `{#if shown}<view id="x" bind:this={box} {@attach (node) => log(node)}></view>{/if}`;

interface AnimatedPage {
	readonly page: FunctionsPage;
	readonly box: ElementNode;
}

function animatedPage(markup: string = BOX, script = ""): AnimatedPage {
	const nodes: ElementNode[] = [];
	const page = callsPage(markup, `let box;\n${script}`, {
		log: (node: ElementNode) => nodes.push(node),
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
function shownOn(page: FunctionsPage, id = "x"): Record<string, TestAnimation["state"]> {
	const entries = [...page.byId(id).animations].map(([name, { state }]) => [name, state] as const);
	return Object.fromEntries(entries);
}

describe("Keyframes", () => {
	it("get Lynx's style names, and are spread between those with an offset", () => {
		const keyframes = [
			{ marginLeft: "0px", easing: "ease-in", "--tone": 1 },
			{ opacity: 0.5 },
			{ opacity: 0.6, offset: 0.5 },
			{ "margin-left": "9px" },
		];

		expect(lynxKeyframes(keyframes)).toEqual({
			"0%": { "margin-left": "0px", "animation-timing-function": "ease-in", "--tone": 1 },
			"25%": { opacity: 0.5 },
			"50%": { opacity: 0.6 },
			"100%": { "margin-left": "9px" },
		});
	});

	it("are spread evenly without offsets, and those with the same one are one", () => {
		const five = Array.from({ length: 5 }, () => ({ opacity: 1 }));
		expect(Object.keys(lynxKeyframes(five))).toEqual(["0%", "25%", "50%", "75%", "100%"]);

		const same = [{ opacity: 0 }, { opacity: 1, offset: 0 }, { color: "red", offset: 0 }, {}];
		expect(lynxKeyframes(same)["0%"]).toEqual({ opacity: 1, color: "red" });
	});

	it.each([[[]], [[{ opacity: 1 }]], [[{ offset: 1, opacity: 0 }, { opacity: 1 }]]])(
		"are refused when there are fewer than two: %j",
		(keyframes) => {
			expect(() => lynxKeyframes(keyframes)).toThrow("at least two keyframes");
		},
	);
});

describe("An element's animation", () => {
	it("starts with the options' defaults, and takes a number for the duration", async () => {
		const { page, box } = animatedPage();
		const { id } = box.animate(MOVE, 200);
		await answered(page);

		expect(page.byId("x").animations.get(id)).toMatchObject({
			keyframes: lynxKeyframes(MOVE),
			timing: { duration: 200, delay: 0, iterations: 1, easing: "linear", fill: "none" },
		});
		expect(page.byId("x").attributes.get("flatten")).toBe(false);
	});

	it("is finished when Lynx says so, for this one alone", async () => {
		const { page, box } = animatedPage();
		const [one, two] = [box.animate(MOVE, 200), box.animate(MOVE, 200)];
		const [first, second] = [endOf(one), endOf(two)];
		await answered(page);
		expect([first, second]).toEqual([[], []]);

		page.engine.endAnimation(page.byId("x"), one.id);
		await answered(page);
		expect([first, second]).toEqual([["finished"], []]);
	});

	it("leaves the app its own listeners of the end", async () => {
		const { page, box } = animatedPage(
			`<view id="x" {@attach (node) => log(node)} main-thread:onanimationend={shown ? heard : null} onanimationend={() => log("background")}></view>`,
			`const heard = (event) => { "main thread"; event.target.setAttribute("title", event.params.animation_name); };`,
		);
		const animation = box.animate(MOVE, 200);
		const end = endOf(animation);
		await answered(page);
		page.engine.endAnimation(page.byId("x"), animation.id);
		await answered(page);

		expect(page.title("x")).toBe(animation.id);
		expect(page.engine.ownEvents).toHaveLength(1);
		expect(end).toEqual(["finished"]);

		page.update({ shown: false });
		const later = box.animate(MOVE, 200);
		const laterEnd = endOf(later);
		await answered(page);
		page.engine.endAnimation(page.byId("x"), later.id);
		await answered(page);
		expect(page.title("x")).toBe(animation.id);
		expect(laterEnd).toEqual(["finished"]);
	});

	it("isn't ended by the end of one inside its element", async () => {
		const { page, box } = animatedPage(
			`<view id="x" {@attach (node) => log(node)}><view id="in"></view></view>`,
		);
		const end = endOf(box.animate(MOVE, 200));
		await answered(page);
		const timing = lynxTiming(10);
		page.byId("in").animations.set("own", { state: "running", keyframes: {}, timing });
		page.engine.endAnimation(page.byId("in"), "own");
		await answered(page);
		expect(end).toEqual([]);
	});

	it("pauses and plays", async () => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, 200);
		animation.pause();
		await answered(page);
		expect(shownOn(page)).toEqual({ [animation.id]: "paused" });
		animation.play();
		await answered(page);
		expect(shownOn(page)).toEqual({ [animation.id]: "running" });
	});

	it.each([false, true])("ends alone when canceled, paused: %s", async (isPaused) => {
		const { page, box } = animatedPage();
		const [one, two] = [box.animate(MOVE, { duration: 200, fill: "both" }), box.animate(MOVE, 200)];
		const end = endOf(one);
		if (isPaused) {
			one.pause();
		}
		await answered(page);
		one.cancel();
		await answered(page);

		expect(end).toEqual(["AbortError: The animation was canceled."]);
		expect(shownOn(page)).toEqual({ [two.id]: "running" });
	});

	it.each(["forwards", "both"] as const)(
		"loses what fill %s shows when canceled after the end",
		async (fill) => {
			const { page, box } = animatedPage();
			const animation = box.animate(MOVE, { duration: 200, fill });
			const end = endOf(animation);
			await answered(page);
			animation.finish();
			await answered(page);
			expect(shownOn(page)).toEqual({ [animation.id]: "ended" });

			animation.cancel();
			await answered(page);
			expect(shownOn(page)).toEqual({});
			expect(end).toEqual(["finished"]);
		},
	);

	it("does nothing more once it has ended", async () => {
		const { page, box } = animatedPage();
		const [ended, canceled] = [box.animate(MOVE, 200), box.animate(MOVE, 200)];
		await answered(page);
		page.engine.endAnimation(page.byId("x"), ended.id);
		canceled.cancel();
		await answered(page);
		const { length } = page.engine.animated;

		ended.play();
		ended.pause();
		ended.finish();
		ended.cancel();
		canceled.play();
		canceled.pause();
		canceled.finish();
		canceled.cancel();
		await answered(page);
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
		await answered(page);
		animation.finish();
		await answered(page);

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
		await answered(page);
		animation.finish();
		await answered(page);
		expect(shownOn(page)).toEqual({ [animation.id]: "ended" });
		expect(end).toEqual(["finished"]);
	});

	it("runs forever, and then has no end to finish at", async () => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, { duration: 200, iterations: Infinity });
		await answered(page);
		expect(page.byId("x").animations.get(animation.id)?.timing.iterations).toBe("infinite");
		expect(() => animation.finish()).toThrow("runs forever");
	});

	it("is canceled when Lynx cancels it, and when its element leaves", async () => {
		const { page, box } = animatedPage();
		const [one, two] = [box.animate(MOVE, 200), box.animate(MOVE, 200)];
		const [first, second] = [endOf(one), endOf(two)];
		await answered(page);
		page.engine.endAnimation(page.byId("x"), one.id, "animationcancel");
		await answered(page);
		expect([first, second]).toEqual([["AbortError: Lynx canceled the animation."], []]);

		page.update({ shown: false });
		await answered(page);
		expect(second).toEqual([expect.stringContaining("AbortError: The animation's element left")]);
		expect(page.errors).toEqual([]);
	});

	it("is refused for an element that isn't on the page", async () => {
		const { page, box } = animatedPage();
		const animation = box.animate(MOVE, 200);
		await answered(page);
		page.update({ shown: false });
		await answered(page);
		animation.cancel();
		await answered(page);

		expect(() => box.animate(MOVE, 200)).toThrow("animate: <view> isn't on the page.");
		expect(page.errors).toEqual([]);
	});

	it("that starts or is canceled before the first frame is taken over goes to its element", async () => {
		const nodes: ElementNode[] = [];
		const page = drawnPage(BOX, "let box;", { log: (node: ElementNode) => nodes.push(node) });
		const [kept, canceled] = [nodes[0]!.animate(MOVE, 200), nodes[0]!.animate(MOVE, 200)];
		canceled.cancel();
		await takenOver(page);

		expect(shownOn(page)).toEqual({ [kept.id]: "running" });
		expect(page.errors).toEqual([]);
	});
});

/** Runs frames until the rows Lynx asked for are made and what waits for their layout has run. */
async function frames(page: FunctionsPage): Promise<void> {
	for (let count = 0; count < 4; count++) {
		page.threads.runFrame();
		await answered(page);
	}
}

describe("A row's animation", () => {
	const LIST = `{#if rows.length > 0}<list>{#each rows as row (row)}<list-item item-key={row}><view id={row} {@attach (node) => log(node)}></view></list-item>{/each}</list>{/if}`;

	/** A list that gets `rows`, of which Lynx asks for the first; each is animated as it comes. */
	async function animatedRows(
		started: (animation: ElementAnimation) => void = () => {},
	): Promise<{ readonly page: FunctionsPage; readonly ends: string[][] }> {
		const ends: string[][] = [];
		const page = callsPage(LIST, "", {
			rows: [],
			log(node: ElementNode) {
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
		await answered(page);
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
		await answered(page);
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
		await answered(page);
		const two = "main-thread-2";
		expect(Object.keys(shownOn(page))).toHaveLength(3);
		expect(page.byId("x").animations.get(two)?.timing).toMatchObject({ duration: 50 });

		page.engine.endAnimation(page.byId("x"), two);
		page.engine.deliver(page.byId("x"), "longpress", {});
		await answered(page);
		expect(page.byId("x").attributes.get("label")).toBe("finished");
		expect(page.title("x")).toBe("AbortError");
		expect(shownOn(page)).toEqual({ [own.id]: "running" });
		expect(page.errors).toEqual([]);
	});
});
