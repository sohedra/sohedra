import { describe, expect, it } from "vitest";

import { ScrollArea, type ScrollAreaRootState } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ScrollAreaMisplaced from "./fixtures/scroll-area-misplaced.svelte";
import ScrollAreaStates from "./fixtures/scroll-area-states.svelte";

describe("ScrollArea's parts", () => {
	it("are all told the same state, whose corner shows with both bars", async () => {
		const told: Record<string, ScrollAreaRootState> = {};
		const { focus, press, props, act } = await drawScreen(ScrollAreaStates, { told });
		const parts = ["Root", "Viewport", "Content"];
		await focus("viewport");
		await press("Down");
		const state = {
			scrolling: true,
			hasOverflowX: false,
			hasOverflowY: true,
			overflowXStart: false,
			overflowXEnd: false,
			overflowYStart: true,
			overflowYEnd: true,
			cornerHidden: true,
		};
		expect(parts.map((part) => told[part])).toEqual([state, state, state]);
		props.width = 30;
		await act();
		const wide = { ...state, hasOverflowX: true, overflowXEnd: true, cornerHidden: false };
		expect(parts.map((part) => told[part])).toEqual([wide, wide, wide]);
	});

	it.each(["Viewport", "Content"] as const)("throws for a %s outside a Root", async (name) => {
		const props = { part: ScrollArea[name] };
		await expect(drawScreen(ScrollAreaMisplaced, props)).rejects.toThrow(
			`Sohedra: <ScrollArea.${name}> must be placed within <ScrollArea.Root>.`,
		);
	});
});
