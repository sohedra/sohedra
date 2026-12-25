// The terminal's platform: the binding's tree order and containment, focus moves recorded before
// the focused element hears of them, and a scheduler that keeps the promises core's fake keeps.
import type { Renderable } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { describe, expect, it } from "vitest";

import { terminalPlatform } from "../../../src/foundation/kernel/index.js";
import { drawn } from "../../kit/kit-app.js";
import KernelTree from "./fixtures/kernel-tree.svelte";

async function tree() {
	const nodes: Record<string, OpenTUIElement> = {};
	const setup = await drawn(KernelTree, { nodes });
	const { first, outer, inner } = nodes as Record<"first" | "outer" | "inner", OpenTUIElement>;
	return { setup, platform: terminalPlatform(setup.renderer), first, outer, inner };
}

describe("terminalPlatform", () => {
	it("is one platform per renderer", async () => {
		const { setup, platform } = await tree();
		expect(terminalPlatform(setup.renderer)).toBe(platform);
	});

	it("orders elements as the tree does, a container before what it holds", async () => {
		const { platform, first, outer, inner } = await tree();
		const { compare } = platform.order;
		expect(compare(first, outer)).toBeLessThan(0);
		expect(compare(outer, inner)).toBeLessThan(0);
		expect(compare(inner, first)).toBeGreaterThan(0);
		expect(compare(inner, inner)).toBe(0);
	});

	it("contains an element and what it holds, and nothing absent", async () => {
		const { platform, first, outer, inner } = await tree();
		const { contains } = platform.tree;
		expect(contains(outer, inner)).toBe(true);
		expect(contains(outer, outer)).toBe(true);
		expect(contains(first, inner)).toBe(false);
		expect(contains(inner, outer)).toBe(false);
		expect(contains(null, inner)).toBe(false);
		expect(contains(outer, null)).toBe(false);
	});

	it("records a focus move before the focused element hears of it", async () => {
		const { platform, first, inner } = await tree();
		const { record } = platform.focus;
		const heard: (OpenTUIElement | null)[] = [];
		(inner.renderable as Renderable).on("focused", () => heard.push(record.element));
		expect(record.element).toBeNull();
		platform.focus.focus(first);
		expect(record.element).toBe(first);
		expect(record.visible).toBe(true);
		platform.focus.focus(inner);
		expect(heard).toEqual([inner]);
		expect(record.within(first)).toBe(false);
		inner.blur();
		expect(record.element).toBeNull();
	});

	it("records the terminal window's focus apart from the element's", async () => {
		const { setup, platform, first } = await tree();
		const { record } = platform.focus;
		platform.focus.focus(first);
		await setup.mockInput.pressKeys(["\u001b[O"]);
		expect(record.appFocused).toBe(false);
		expect(record.element).toBe(first);
		// The test renderer reports no focus-in after a focus-out: the renderer's event stands in.
		setup.renderer.emit("focus");
		expect(record.appFocused).toBe(true);
	});
});

describe("the terminal's scheduler", () => {
	it("runs nothing before it returns", async () => {
		const { setup, platform } = await tree();
		const ran: string[] = [];
		const { scheduler } = platform;
		scheduler.timeout(() => ran.push("timeout"), 0);
		scheduler.frame(() => ran.push("frame"));
		scheduler.microtask(() => ran.push("microtask"));
		expect(ran).toEqual([]);
		await Promise.resolve();
		expect(ran).toEqual(["microtask"]);
		await new Promise((resolve) => setTimeout(resolve, 0));
		await setup.renderOnce();
		expect(ran.toSorted()).toEqual(["frame", "microtask", "timeout"]);
	});

	it("runs the frames requested so far in order, before their microtasks; later ones wait", async () => {
		const { setup, platform } = await tree();
		const ran: string[] = [];
		const { scheduler } = platform;
		scheduler.frame(() => {
			ran.push("a");
			scheduler.microtask(() => ran.push("a's microtask"));
			scheduler.frame(() => ran.push("next frame"));
		});
		const cancel = scheduler.frame(() => ran.push("canceled"));
		scheduler.frame(() => ran.push("b"));
		cancel();
		await setup.renderOnce();
		expect(ran).toEqual(["a", "b", "a's microtask"]);
		await setup.renderOnce();
		expect(ran).toEqual(["a", "b", "a's microtask", "next frame"]);
	});

	it("runs the rest of a frame's callbacks when one throws, then reports its error", async () => {
		const { setup, platform } = await tree();
		const ran: string[] = [];
		platform.scheduler.frame(() => {
			throw new Error("first");
		});
		platform.scheduler.frame(() => ran.push("second"));
		const errors: unknown[] = [];
		setup.renderer.on("render:error", ({ error }: { error: unknown }) => errors.push(error));
		await setup.renderOnce();
		expect(ran).toEqual(["second"]);
		expect(errors).toEqual([new Error("first")]);
	});

	it("runs microtasks in order, skips a canceled one, and runs them before a later timeout", async () => {
		const { platform } = await tree();
		const ran: string[] = [];
		const { scheduler } = platform;
		scheduler.timeout(() => ran.push("timeout"), 0);
		scheduler.microtask(() => ran.push("one"));
		scheduler.microtask(() => ran.push("canceled"))();
		scheduler.microtask(() => ran.push("two"));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(ran).toEqual(["one", "two", "timeout"]);
	});

	it("tells time on the clock a part stamps OpenTUI's events with", async () => {
		const { platform } = await tree();
		const before = performance.now();
		const now = platform.scheduler.now();
		expect(now).toBeGreaterThanOrEqual(before);
		expect(now).toBeLessThanOrEqual(performance.now());
	});
});
