// Drawer.Backdrop: the part contract of the backdrop behind a drawer, open while the drawer is,
// and the swipe release strength it finishes a dismissal at.

import type { Component } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DrawerBackdropState } from "#lib/components/drawer/drawer-types.js";
import { Drawer } from "#lib/components/drawer/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { setupSwipeTestEnv, simulateTimedDownSwipe } from "../../kit/kit-swipe.js";
import { flushAnimationFrames } from "../../kit/kit-viewport.js";
import DrawerDemoTree from "./fixtures/drawer-demo-tree.svelte";
import DrawerWrapper from "./fixtures/drawer-wrapper.svelte";

/** The drawer entry, where the server finds each part. */
const DRAWER = new URL("../../../src/components/drawer/index.ts", import.meta.url).href;

/**
 * Drawer.Backdrop as the conformance suite sees it: in a non-modal Root (not portalled) whose `open` the state props set.
 */
const backdropSetup: ConformanceSetup<DrawerBackdropState> = {
	part: Drawer.Backdrop as Component<Record<string, unknown>>,
	wrapper: DrawerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DRAWER, name: "Drawer.Backdrop" },
		wrapper: {
			url: new URL("./fixtures/drawer-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
};

describeConformance("Drawer.Backdrop", () => backdropSetup);

describe("Drawer.Backdrop", () => {
	it("takes the strength of a dismissing swipe's release, and drops it when the drawer stays open", async () => {
		const env = setupSwipeTestEnv();
		onTestFinished(() => env.cleanup());
		// The app keeps the drawer open: the release's exit styles stay until the next frame.
		await render(DrawerDemoTree, {
			rejectClose: true,
			includeBackdrop: true,
			viewportStyle: "height: 300px",
			popupStyle: "height: 200px",
		});
		const popup = page.getByTestId("popup").element();
		const backdrop = page.getByTestId("backdrop").element();
		const strength = (element: HTMLElement | SVGElement) =>
			element.style.getPropertyValue("--drawer-swipe-strength");
		env.pointAt(popup);

		// A fast flick: the release finishes sooner than the full duration.
		await simulateTimedDownSwipe(
			page.getByTestId("viewport").element(),
			100,
			250,
			1000,
			1010,
			1040,
		);

		expect(popup).toHaveAttribute("data-ending-style");
		expect(Number(strength(popup))).toBeLessThan(1);
		expect(strength(backdrop)).toBe(strength(popup));

		await flushAnimationFrames(2);
		expect(strength(backdrop)).toBe("1");
	});
});
