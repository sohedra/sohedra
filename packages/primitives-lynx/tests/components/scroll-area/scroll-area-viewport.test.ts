// ScrollArea.Viewport on Lynx: what its scroll-view reports becomes the edges that overflow.
import { fireEvent, render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { ScrollAreaRootProps } from "../../../src/index.js";
import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";

const viewport = () => screen.getByTestId("viewport");
const state = () => screen.getByTestId("state").text;

/** The demo, 100 high over content of `scrollHeight`, as Lynx reports it. */
async function draw(props: ScrollAreaRootProps = {}, scrollHeight = 300) {
	const page = await render(ScrollAreaDemo, { props });
	await fireEvent.layout(viewport(), { left: 0, top: 0, width: 200, height: 100 });
	await fireEvent(viewport(), "contentsizechanged", { scrollWidth: 200, scrollHeight });
	const scrollTo = (scrollTop: number) =>
		fireEvent(viewport(), "scroll", { scrollTop, scrollLeft: 0, scrollWidth: 200, scrollHeight });
	return { page, scrollTo };
}

describe("ScrollArea.Viewport", () => {
	it("says which edges have more behind them, and has a class for each", async () => {
		const { scrollTo } = await draw();
		expect(state()).toBe("hasOverflowY overflowYEnd");
		await scrollTo(50);
		expect(state()).toContain("overflowYStart overflowYEnd");
		expect(viewport().attribute("class")).toContain("ui-overflow-y-start");
		// A phone's last scroll ends a part of a pixel early.
		await scrollTo(199.4);
		expect(state()).not.toContain("overflowYEnd");
	});

	it("says nothing of content that fits", async () => {
		await draw({}, 80);
		expect(state()).toBe("nothing");
	});

	it("counts an edge only past its threshold", async () => {
		const { scrollTo, page } = await draw({ overflowEdgeThreshold: 60 });
		await scrollTo(50);
		expect(state()).not.toContain("overflowYStart");
		await page.rerender({ overflowEdgeThreshold: 20 });
		expect(state()).toContain("overflowYStart");
	});

	it("shows that a finger scrolls it, for a while", async () => {
		const { scrollTo } = await draw();
		await scrollTo(10);
		expect(state()).not.toContain("scrolling");
		await fireEvent(viewport(), "touchstart");
		await scrollTo(20);
		expect(state()).toContain("scrolling");
		await vi.waitFor(() => expect(state()).not.toContain("scrolling"), 1000);
	});
});
