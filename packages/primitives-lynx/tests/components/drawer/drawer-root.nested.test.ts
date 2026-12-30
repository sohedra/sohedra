import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	goBack,
	holdClock,
	isShown,
	layOut,
	moved,
	putFinger,
	tap,
	variable,
} from "../../kit/kit-drawer.js";
import { later } from "../../kit/kit-time.js";
import DrawerNested from "./fixtures/drawer-nested.svelte";

holdClock();

/** The settings drawer, 600 high, with those of `openers` in it open too. */
async function draw(
	openers: readonly string[] = [],
	props: Partial<ComponentProps<typeof DrawerNested>> = {},
) {
	const log: string[] = [];
	const page = await render(DrawerNested, { props: { log, ...props } });
	await tap("trigger");
	await layOut("popup", 400, 600);
	const heights: Record<string, [string, number]> = {
		more: ["inner popup", 200],
		most: ["third popup", 300],
	};
	for (const opener of openers) {
		await later();
		await tap(opener);
		const [popup, height] = heights[opener]!;
		await layOut(popup, 400, height);
	}
	await later();
	log.length = 0;
	return { log, ...page };
}
const says = (name: string, id = "popup") => classesOf(id).includes(name);

describe("Drawer in a drawer", () => {
	it("tells the outer one's styles how many are open, and how high the front one is", async () => {
		await draw();
		expect(variable("--nested-drawers")).toBe("0");
		expect(variable("--drawer-frontmost-height")).toBe("600px");
		// Its own height is free until another is in front of it.
		expect(variable("--drawer-height")).toBeUndefined();
		await tap("more");
		await layOut("inner popup", 400, 200);
		await later();
		expect(variable("--nested-drawers")).toBe("1");
		expect(variable("--drawer-frontmost-height")).toBe("200px");
		expect(variable("--drawer-height")).toBe("600px");
		expect(says("ui-nested-drawer-open")).toBe(true);
		expect(classesOf("viewport")).toEqual(["ui-open"]);
		expect(classesOf("inner viewport")).toEqual(["ui-open", "ui-nested"]);
		await tap("most");
		await layOut("third popup", 400, 300);
		expect(variable("--nested-drawers")).toBe("2");
		expect(variable("--drawer-frontmost-height")).toBe("300px");
		expect(variable("--nested-drawers", "inner popup")).toBe("1");
	});

	it("tells it as soon as the inner one begins to close", async () => {
		await draw(["more"]);
		startTransitions();
		await tap("inner close");
		expect(classesOf("inner popup")).toContain("ui-ending-style");
		expect(says("ui-nested-drawer-open")).toBe(false);
		expect(variable("--drawer-frontmost-height")).toBe("600px");
		// The outer one keeps its height until the inner one is gone.
		expect(variable("--drawer-height")).toBe("600px");
	});

	it("tells it when the app takes the open inner one away", async () => {
		const { rerender } = await draw(["more"]);
		await rerender({ hasInner: false });
		await later();
		expect([variable("--nested-drawers"), says("ui-nested-drawer-open")]).toEqual(["0", false]);
		expect(variable("--drawer-frontmost-height")).toBe("600px");
	});

	it("isn't what a dialog is, which counts for none of these", async () => {
		await draw();
		await tap("ask");
		expect(isShown("dialog")).toBe(true);
		expect([variable("--nested-drawers"), says("ui-nested-drawer-open")]).toEqual(["0", false]);
	});

	it("closes alone, one at a time, on Back and on a tap beside it", async () => {
		const { log } = await draw(["more", "most"]);
		await goBack("third popup");
		await later();
		await tap("inner viewport");
		await later();
		expect([isShown("inner popup"), isShown("popup")]).toEqual([false, true]);
		await tap("backdrop");
		expect(log).toEqual([
			"third close escape-key",
			"inner close outside-press",
			"outer close outside-press",
		]);
	});

	it("draws no backdrop of its own but with `forceRender`, which no drag fades", async () => {
		const { rerender } = await draw(["more"]);
		expect([isShown("backdrop"), isShown("inner backdrop")]).toEqual([true, false]);
		await rerender({ forceRender: true });
		const finger = await putFinger(byId("inner title"));
		await finger.to(0, 0);
		await finger.to(0, 60);
		expect(variable("--drawer-swipe-progress", "inner backdrop")).toBe("0");
	});
});

describe("A finger on a drawer in a drawer", () => {
	it("drags that one alone, and the outer one says so", async () => {
		const { log } = await draw(["more"]);
		const finger = await putFinger(byId("inner title"));
		await finger.to(0, 0);
		await finger.to(0, 8);
		expect(says("ui-nested-drawer-swiping")).toBe(false);
		await finger.to(0, 60);
		expect([moved("inner popup"), moved()]).toEqual([
			["0px", "60px"],
			["0px", "0px"],
		]);
		expect([says("ui-nested-drawer-swiping"), says("ui-swiping")]).toEqual([true, false]);
		await finger.up(2000);
		expect(says("ui-nested-drawer-swiping")).toBe(false);
		expect(log).toEqual([]);
	});

	it("is known to each drawer around it, and closes the front one alone", async () => {
		const { log } = await draw(["more", "most"]);
		const finger = await putFinger(byId("third title"));
		await finger.to(0, 0);
		await finger.to(0, 200, 2000);
		expect(["popup", "inner popup"].map((id) => says("ui-nested-drawer-swiping", id))).toEqual([
			true,
			true,
		]);
		await finger.up(2000);
		await later();
		expect(log).toEqual(["third close swipe"]);
		expect(says("ui-nested-drawer-swiping")).toBe(false);
	});

	it.each(["Back closes the inner one", "a scroller takes it over"])(
		"is over for the outer one once %s",
		async (how) => {
			await draw(["more"]);
			const finger = await putFinger(byId("inner title"));
			await finger.to(0, 0);
			await finger.to(0, 60);
			expect(says("ui-nested-drawer-swiping")).toBe(true);
			if (how.startsWith("Back")) {
				await goBack("inner popup");
			} else {
				await finger.lost();
			}
			expect(says("ui-nested-drawer-swiping")).toBe(false);
		},
	);

	it("drags the outer one once the inner one has gone, and not while it is open", async () => {
		await draw(["more"]);
		const outer = await putFinger(byId("title"));
		await outer.to(0, 0);
		await outer.to(0, 60);
		expect(moved()).toEqual(["0px", "0px"]);
		await tap("inner close");
		await later();
		const finger = await putFinger(byId("title"));
		await finger.to(0, 0);
		await finger.to(0, 60);
		expect(moved()).toEqual(["0px", "60px"]);
	});
});
