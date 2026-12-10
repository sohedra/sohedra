// ScrollAreaStore: which axis shows as scrolling and for how long, which scrolls count as the
// user's, hover and touch modality, settled measurements, and the thumb drag in progress.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { computeScrollGeometry } from "../../../src/components/scroll-area/scroll-area-rules.js";
import { ScrollAreaStore } from "../../../src/components/scroll-area/scroll-area-store.svelte.js";
import type {
	OverflowEdgeThreshold,
	ThumbDrag,
} from "../../../src/components/scroll-area/scroll-area-types.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

function setup() {
	const platform = createFakePlatform();
	const props = $state<{ overflowEdgeThreshold?: OverflowEdgeThreshold }>({});
	let store!: ScrollAreaStore;
	root(() => {
		store = new ScrollAreaStore(() => props, { rootId: "root", platform });
		store.connect();
	});
	flushSync();
	return { platform, props, store };
}

const drag = (
	pointerId: number,
	orientation: ThumbDrag["orientation"] = "vertical",
): ThumbDrag => ({
	pointerId,
	orientation,
	startX: 0,
	startY: 0,
	startScrollTop: 0,
	startScrollLeft: 0,
});

describe("ScrollAreaStore", () => {
	it("shows the axis that moved as scrolling until scrolling pauses", () => {
		const { store, platform } = setup();
		store.scrolled({ x: 0, y: 10 });
		expect(store.scrollingY).toBe(true);
		expect(store.scrollingX).toBe(false);
		expect(store.state.scrolling).toBe(true);
		platform.scheduler.advance(499);
		expect(store.scrollingY).toBe(true);
		store.scrolled({ x: 5, y: 10 });
		expect(store.scrollingX).toBe(true);
		platform.scheduler.advance(500);
		expect(store.state.scrolling).toBe(false);
	});

	it("ignores programmatic scrolls until the user interacts, then again once scrolling pauses", () => {
		const { store, platform } = setup();
		store.viewportScrolled({ x: 0, y: 10 });
		expect(store.scrollingY).toBe(false);

		store.userInteracted();
		store.viewportScrolled({ x: 0, y: 20 });
		expect(store.scrollingY).toBe(true);

		platform.scheduler.advance(600);
		store.viewportScrolled({ x: 0, y: 30 });
		expect(store.scrollingY).toBe(false);
	});

	it("counts every scroll in touch modality as the user's", () => {
		const { store } = setup();
		store.pointerPressed("touch");
		store.viewportScrolled({ x: 0, y: 10 });
		expect(store.scrollingY).toBe(true);
	});

	it("hovers only with a non-touch pointer", () => {
		const { store } = setup();
		store.pointerMoved("touch", true);
		expect(store.hovering).toBe(false);
		expect(store.touchModality).toBe(true);
		store.pointerMoved("mouse", true);
		expect(store.hovering).toBe(true);
		store.pointerLeft();
		expect(store.hovering).toBe(false);
	});

	it("keeps the current values when a measurement repeats them", () => {
		const { store } = setup();
		const geometry = computeScrollGeometry(
			{
				scrollHeight: 400,
				scrollWidth: 100,
				clientHeight: 100,
				clientWidth: 100,
				scrollTop: 0,
				scrollLeft: 0,
				rtl: false,
				scrollbarY: { crossSize: 10, trackSize: 100, padding: 0 },
				scrollbarX: null,
				thumbYMargin: 0,
				thumbXMargin: null,
			},
			store.overflowEdgeThreshold,
			store.cornerSize,
		)!;
		store.measured(geometry, false);
		const { hidden, thumbSize } = store;
		expect(store.state).toMatchObject({
			hasOverflowY: true,
			hasOverflowX: false,
			overflowYEnd: true,
		});
		store.measured({ ...geometry, hidden: { ...geometry.hidden } }, false);
		expect(store.hidden).toBe(hidden);
		expect(store.thumbSize).toBe(thumbSize);
		// The corner is only tracked while one is rendered.
		expect(store.cornerSize).toEqual({ width: 0, height: 0 });
	});

	it("ignores a second pointer while the running drag holds its pointer, else lets it take over", () => {
		const { store } = setup();
		expect(store.startDrag(drag(1), { activeHeld: false })).toBe(true);
		expect(store.startDrag(drag(2), { activeHeld: true })).toBe(false);
		expect(store.drag?.pointerId).toBe(1);
		expect(store.startDrag(drag(2), { activeHeld: false })).toBe(true);
		expect(store.dragOf(1)).toBeNull();
		expect(store.dragOf(2)).not.toBeNull();
	});

	it("stops showing the dragged axis as scrolling when the drag ends", () => {
		const { store } = setup();
		store.startDrag(drag(1, "horizontal"), { activeHeld: false });
		store.dragged("horizontal");
		expect(store.scrollingX).toBe(true);
		expect(store.endDrag(2)).toBeNull();
		expect(store.endDrag(1)?.orientation).toBe("horizontal");
		expect(store.scrollingX).toBe(false);
		expect(store.drag).toBeNull();
	});

	it("reads the parts' states, the scrollbars' rendering and the viewport's tab stop from a measurement", () => {
		const { store } = setup();
		expect(store.measuredOnce).toBe(false);
		expect(store.viewportFocusable).toBe(false);
		expect(store.scrollbarRendered("vertical", false)).toBe(false);
		expect(store.scrollbarRendered("vertical", true)).toBe(true);

		store.measured(null, false);
		expect(store.measuredOnce).toBe(true);
		expect(store.viewportFocusable).toBe(false);

		const geometry = computeScrollGeometry(
			{
				scrollHeight: 400,
				scrollWidth: 100,
				clientHeight: 100,
				clientWidth: 100,
				scrollTop: 0,
				scrollLeft: 0,
				rtl: false,
				scrollbarY: { crossSize: 10, trackSize: 100, padding: 0 },
				scrollbarX: null,
				thumbYMargin: 0,
				thumbXMargin: null,
			},
			store.overflowEdgeThreshold,
			store.cornerSize,
		)!;
		store.measured(geometry, true);
		expect(store.viewportFocusable).toBe(true);
		expect(store.scrollbarRendered("vertical", false)).toBe(true);
		expect(store.scrollbarRendered("horizontal", false)).toBe(false);

		store.hoveredOnMount();
		store.scrolled({ x: 0, y: 10 });
		expect(store.scrollbarState("vertical")).toMatchObject({
			orientation: "vertical",
			hovering: true,
			scrolling: true,
			hasOverflowY: true,
			overflowYEnd: true,
		});
		expect(store.scrollbarState("horizontal").scrolling).toBe(false);
		expect(store.thumbState("horizontal")).toEqual({ scrolling: false, orientation: "horizontal" });
	});

	it("keeps each part's element until that part unmounts", () => {
		const { store } = setup();
		const viewport = {};
		store.setElement("viewport", viewport);
		expect(store.element("viewport")).toBe(viewport);
		expect(store.element("thumbY")).toBeNull();
		store.setElement("viewport", null);
		expect(store.element("viewport")).toBeNull();
	});

	it("follows the overflowEdgeThreshold prop", () => {
		const { store, props } = setup();
		props.overflowEdgeThreshold = 4;
		expect(store.overflowEdgeThreshold).toEqual({ xStart: 4, xEnd: 4, yStart: 4, yEnd: 4 });
	});
});
