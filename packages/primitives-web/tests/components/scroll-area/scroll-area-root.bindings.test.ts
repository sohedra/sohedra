// The style that hides the viewport's native scrollbar goes where the scroll area's elements are,
// once per place: into the document's head, or into the shadow root the scroll area is mounted
// in, however many scroll areas share it.
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";

import ScrollAreaStyles from "./fixtures/scroll-area-styles.svelte";

const CLASS_NAME = "sohedra-disable-scrollbar";

/** The style elements under `root` that carry the rule. */
function scrollbarStyles(root: ParentNode) {
	return [...root.querySelectorAll("style")].filter((style) =>
		style.textContent?.includes(CLASS_NAME),
	);
}

function mountInShadowRoot(count: number) {
	const host = document.body.appendChild(document.createElement("div"));
	const shadowRoot = host.attachShadow({ mode: "open" });
	const app = mount(ScrollAreaStyles, { target: shadowRoot, props: { count } });
	flushSync();
	onTestFinished(() => {
		void unmount(app);
		host.remove();
	});
	return shadowRoot;
}

describe("ScrollArea.Root", () => {
	describe("scrollbar style", () => {
		it("hides the native scrollbar in a shadow root", () => {
			const shadowRoot = mountInShadowRoot(1);
			const viewport = shadowRoot.querySelector('[data-testid="viewport"]') as HTMLElement;

			expect(getComputedStyle(viewport).scrollbarWidth).toBe("none");
		});

		it("adds the style once to a shadow root for several scroll areas", () => {
			const shadowRoot = mountInShadowRoot(3);

			expect(scrollbarStyles(shadowRoot)).toHaveLength(1);
		});

		it("adds the style once to the document for several scroll areas", async () => {
			const screen = await render(ScrollAreaStyles, { count: 3 });

			expect(screen.getByTestId("viewport").elements()).toHaveLength(3);
			expect(scrollbarStyles(document)).toHaveLength(1);
			expect(getComputedStyle(screen.getByTestId("viewport").elements()[0]!).scrollbarWidth).toBe(
				"none",
			);
		});
	});
});
