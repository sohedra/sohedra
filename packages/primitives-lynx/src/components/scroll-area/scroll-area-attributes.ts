// ScrollArea's styling hooks on Lynx: the classes its parts render, and how state maps to them.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { ScrollAreaRootState } from "./scroll-area-types.js";

/** The classes ScrollArea.Root renders. */
export const ScrollAreaRootClasses = {
	/** Present when the user scrolls inside the scroll area. */
	scrolling: "ui-scrolling",
	/** Present when the scroll area content is wider than the viewport. */
	hasOverflowX: "ui-has-overflow-x",
	/** Present when the scroll area content is taller than the viewport. */
	hasOverflowY: "ui-has-overflow-y",
	/** Present when there is overflow on the horizontal start side. */
	overflowXStart: "ui-overflow-x-start",
	/** Present when there is overflow on the horizontal end side. */
	overflowXEnd: "ui-overflow-x-end",
	/** Present when there is overflow on the vertical start side. */
	overflowYStart: "ui-overflow-y-start",
	/** Present when there is overflow on the vertical end side. */
	overflowYEnd: "ui-overflow-y-end",
} as const;

/** The classes ScrollArea.Viewport renders. */
export const ScrollAreaViewportClasses = ScrollAreaRootClasses;

/** The classes ScrollArea.Content renders. */
export const ScrollAreaContentClasses = ScrollAreaRootClasses;

const present = (name: string) => (value: boolean) => (value ? name : null);

/** Every part's state → classes; there is no corner to hide. */
export const scrollAreaStateMapping: StateAttributesMapping<ScrollAreaRootState> = {
	hasOverflowX: present(ScrollAreaRootClasses.hasOverflowX),
	hasOverflowY: present(ScrollAreaRootClasses.hasOverflowY),
	overflowXStart: present(ScrollAreaRootClasses.overflowXStart),
	overflowXEnd: present(ScrollAreaRootClasses.overflowXEnd),
	overflowYStart: present(ScrollAreaRootClasses.overflowYStart),
	overflowYEnd: present(ScrollAreaRootClasses.overflowYEnd),
	cornerHidden: () => null,
};
