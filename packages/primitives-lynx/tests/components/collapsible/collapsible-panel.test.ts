import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawPhone,
	isShown,
	layOutContent,
	tap,
	type CollapsiblePageProps,
} from "../../kit/kit-collapsible.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import CollapsibleOwnParts from "./fixtures/collapsible-own-parts.svelte";

holdTimers();

const panel = () => byId("panel");
const height = () => panel().style("--collapsible-panel-height");
const width = () => panel().style("--collapsible-panel-width");
/** The classes of the panel that say where its transition is. */
const transition = () => classesOf("panel").filter((name) => name.endsWith("-style"));
const settle = () => fireEvent(panel(), "transitionend");

/** A page on which Lynx tells of a transition for each style that changes. */
async function draw(props: CollapsiblePageProps = {}) {
	const page = await drawPhone(props);
	startTransitions();
	return page;
}
/** The same, with the details open and still. */
async function drawOpen(props: CollapsiblePageProps = {}) {
	const page = await draw(props);
	await tap("trigger");
	await layOutContent();
	await settle();
	expect(height()).toBe("auto");
	return page;
}

describe("Collapsible.Panel as it opens", () => {
	it("waits in its starting style for the size of its content, and ends at any size", async () => {
		await draw();
		await tap("trigger");
		expect([height(), transition()]).toEqual(["auto", ["ui-starting-style"]]);
		await layOutContent({ height: 40, width: 200 });
		expect([height(), width(), transition()]).toEqual(["40px", "200px", []]);
		await settle();
		expect([height(), width()]).toEqual(["auto", "auto"]);
	});

	it("goes on without a size when Lynx tells of none", async () => {
		await draw();
		await tap("trigger");
		await later(300);
		expect([height(), transition()]).toEqual(["auto", []]);
	});

	it("follows content that grows meanwhile, but not after", async () => {
		await draw();
		await tap("trigger");
		await layOutContent({ height: 40 });
		await layOutContent({ height: 80 });
		expect(height()).toBe("80px");
		await settle();
		await layOutContent({ height: 120 });
		expect(height()).toBe("auto");
	});

	it("keeps its size when its content only moves, which Lynx rounds otherwise", async () => {
		await draw();
		await tap("trigger");
		await layOutContent({ height: 40 });
		await layOutContent({ height: 39.8, top: 12 });
		expect(height()).toBe("40px");
	});

	it("takes the size from the last time at once", async () => {
		await drawOpen();
		await tap("trigger");
		await settle();
		expect(isShown("panel")).toBe(false);
		await tap("trigger");
		expect(height()).toBe("40px");
	});

	it("doesn't move at the start, for one that is open then, and has keyframes later", async () => {
		await draw({ defaultOpen: true });
		expect([transition(), panel().style("animation-name")]).toEqual([[], "none"]);
		await tap("trigger");
		expect(panel().style("animation-name")).toBeUndefined();
		await settle();
		await tap("trigger");
		expect(panel().style("animation-name")).toBeUndefined();
	});
});

describe("Collapsible.Panel as it closes", () => {
	it("starts from the size of its content, and goes once its transition ends", async () => {
		await drawOpen();
		await layOutContent({ height: 60 });
		await tap("trigger");
		expect([height(), transition()]).toEqual(["60px", ["ui-ending-style"]]);
		expect(classesOf("panel")).toContain("ui-closed");
		await later(1000);
		expect(isShown("panel")).toBe(true);
		await settle();
		expect(isShown("panel")).toBe(false);
	});

	it("goes at once when nothing starts to move", async () => {
		await drawPhone({ defaultOpen: true });
		await tap("trigger");
		expect(isShown("panel")).toBe(false);
	});

	it("goes at once when it was never shown at a size", async () => {
		await draw();
		await tap("trigger");
		await tap("trigger");
		expect(isShown("panel")).toBe(false);
	});

	it("goes after a moment when Lynx never told of a size", async () => {
		await draw();
		await tap("trigger");
		await later(300);
		await tap("trigger");
		expect([isShown("panel"), transition()]).toEqual([true, []]);
		await later(300);
		expect(isShown("panel")).toBe(false);
	});

	it("is done once the app takes its own element away", async () => {
		const { rerender } = await render(CollapsibleOwnParts, { props: { hasPanel: true } });
		await tap("trigger");
		await layOutContent();
		startTransitions();
		await tap("trigger");
		await rerender({ hasPanel: false });
		await rerender({ hasPanel: true });
		expect(isShown("panel")).toBe(false);
	});

	it("goes with a collapsible that the app takes away meanwhile", async () => {
		const { rerender, log } = await drawOpen();
		await tap("trigger");
		await rerender({ hasCollapsible: false });
		await later(6000);
		expect([isShown("root"), log]).toEqual([false, ["open trigger-press", "close trigger-press"]]);
	});
});

describe("Collapsible.Panel that is interrupted", () => {
	it("stays when it opens again before it has closed", async () => {
		await drawOpen();
		await tap("trigger");
		const closing = panel();
		await tap("trigger");
		expect([height(), transition(), classesOf("panel").includes("ui-open")]).toEqual([
			"40px",
			[],
			true,
		]);
		await settle();
		expect([panel(), height()]).toEqual([closing, "auto"]);
	});

	it("closes when it is tapped before it has opened", async () => {
		await draw();
		await tap("trigger");
		await layOutContent();
		await tap("trigger");
		expect([height(), transition()]).toEqual(["40px", ["ui-ending-style"]]);
		await settle();
		expect(isShown("panel")).toBe(false);
	});

	it("opens and closes again as before", async () => {
		await drawOpen();
		await tap("trigger");
		await tap("trigger");
		await settle();
		await tap("trigger");
		expect([isShown("panel"), transition()]).toEqual([true, ["ui-ending-style"]]);
		await settle();
		expect(isShown("panel")).toBe(false);
	});
});

describe("Collapsible.Panel with `keepMounted`", () => {
	it("is out of the layout while it is closed, whatever its style says", async () => {
		await draw({ panel: { keepMounted: true, style: "display: flex" } });
		const [, kept] = byId("root").children;
		expect([kept!.text, kept!.style("display")]).toEqual(["It ships on Monday.", "none"]);
		await tap("trigger");
		expect([panel(), kept!.style("display")]).toEqual([kept, "flex"]);
	});

	it("opens to the size it had, though it has none while it is hidden", async () => {
		await drawOpen({ panel: { keepMounted: true } });
		const kept = panel();
		await tap("trigger");
		await settle();
		expect(kept.style("display")).toBe("none");
		await fireEvent.layout(kept.children[0]!, { left: 0, top: 0, width: 0, height: 0 });
		await tap("trigger");
		expect([panel(), height()]).toEqual([kept, "40px"]);
	});
});
