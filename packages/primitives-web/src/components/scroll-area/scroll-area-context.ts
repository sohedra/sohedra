// ScrollArea's contexts: defined here, on the web, and typed for the web. Core never reads a
// context. The Root sets its store; the Viewport and each Scrollbar set what the parts inside them
// need of them.

import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ScrollAreaStore } from "@sohedra/primitives-core/scroll-area";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** What ScrollArea.Content asks of its Viewport. */
export interface ScrollAreaViewportView {
	/** Measures the viewport and places the thumbs again. */
	measure(): void;
}

/** What ScrollArea.Thumb reads of its Scrollbar. */
export interface ScrollAreaScrollbarView {
	/** The axis the scrollbar scrolls. */
	readonly orientation: Orientation;
}

/** The scroll area the parts below belong to. */
export const ScrollAreaRootContext = defineContext<ScrollAreaStore<WebTypes>>("ScrollArea.Root");

/** The viewport the content below sits in. */
export const ScrollAreaViewportContext =
	defineContext<ScrollAreaViewportView>("ScrollArea.Viewport");

/** The scrollbar the thumb below sits in. */
export const ScrollAreaScrollbarContext =
	defineContext<ScrollAreaScrollbarView>("ScrollArea.Scrollbar");
