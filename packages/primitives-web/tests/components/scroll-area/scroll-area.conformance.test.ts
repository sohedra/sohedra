// The part contract of each ScrollArea part. A part's state comes from measuring the viewport, not
// from props, so the suite runs its stateless checks; every part but the Root sits in what it
// needs of the scroll area.
import type { Component } from "svelte";

import { ScrollArea } from "#lib/components/scroll-area/index.js";
import type {
	ScrollAreaContentState,
	ScrollAreaRootState,
	ScrollAreaScrollbarState,
	ScrollAreaThumbState,
	ScrollAreaViewportState,
} from "#lib/components/scroll-area/scroll-area-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ScrollAreaRootWrapper from "./fixtures/scroll-area-root-wrapper.svelte";
import ScrollAreaScrollbarWrapper from "./fixtures/scroll-area-scrollbar-wrapper.svelte";
import ScrollAreaViewportWrapper from "./fixtures/scroll-area-viewport-wrapper.svelte";

/** The scroll-area entry, where the server finds each part. */
const SCROLL_AREA = new URL("../../../src/components/scroll-area/index.ts", import.meta.url).href;

/** Where the server finds a wrapper fixture. */
const wrapper = (name: string) => ({
	url: new URL(`./fixtures/${name}.svelte`, import.meta.url).href,
	name: "default",
});

type Part = Component<Record<string, unknown>>;
type Wrapper = Component<ConformanceWrapperProps>;

const rootSetup: ConformanceSetup<ScrollAreaRootState> = {
	part: ScrollArea.Root as unknown as Part,
	defaultTag: "div",
	server: { part: { url: SCROLL_AREA, name: "ScrollArea.Root" } },
};

describeConformance("ScrollArea.Root", () => rootSetup);

const viewportSetup: ConformanceSetup<ScrollAreaViewportState> = {
	part: ScrollArea.Viewport as unknown as Part,
	wrapper: ScrollAreaRootWrapper as Wrapper,
	defaultTag: "div",
	server: {
		part: { url: SCROLL_AREA, name: "ScrollArea.Viewport" },
		wrapper: wrapper("scroll-area-root-wrapper"),
	},
};

describeConformance("ScrollArea.Viewport", () => viewportSetup);

const contentSetup: ConformanceSetup<ScrollAreaContentState> = {
	part: ScrollArea.Content as unknown as Part,
	wrapper: ScrollAreaViewportWrapper as Wrapper,
	defaultTag: "div",
	server: {
		part: { url: SCROLL_AREA, name: "ScrollArea.Content" },
		wrapper: wrapper("scroll-area-viewport-wrapper"),
	},
};

describeConformance("ScrollArea.Content", () => contentSetup);

/** Kept mounted: the scroll area in the harness has nothing to scroll. */
const scrollbarSetup: ConformanceSetup<ScrollAreaScrollbarState> = {
	part: ScrollArea.Scrollbar as unknown as Part,
	wrapper: ScrollAreaRootWrapper as Wrapper,
	props: { keepMounted: true },
	defaultTag: "div",
	server: {
		part: { url: SCROLL_AREA, name: "ScrollArea.Scrollbar" },
		wrapper: wrapper("scroll-area-root-wrapper"),
	},
};

describeConformance("ScrollArea.Scrollbar", () => scrollbarSetup);

const thumbSetup: ConformanceSetup<ScrollAreaThumbState> = {
	part: ScrollArea.Thumb as unknown as Part,
	wrapper: ScrollAreaScrollbarWrapper as Wrapper,
	defaultTag: "div",
	server: {
		part: { url: SCROLL_AREA, name: "ScrollArea.Thumb" },
		wrapper: wrapper("scroll-area-scrollbar-wrapper"),
	},
};

describeConformance("ScrollArea.Thumb", () => thumbSetup);
