import type { Orientation, PlatformTypes, Platform } from "../../foundation/kernel/index.js";

/** The state of ScrollArea.Root, which its `render` snippet, `class` and `style` receive. */
export interface ScrollAreaRootState {
	/** Whether the scroll area is being scrolled. */
	scrolling: boolean;
	/** Whether horizontal overflow is present. */
	hasOverflowX: boolean;
	/** Whether vertical overflow is present. */
	hasOverflowY: boolean;
	/** Whether there is overflow on the inline start side for the horizontal axis. */
	overflowXStart: boolean;
	/** Whether there is overflow on the inline end side for the horizontal axis. */
	overflowXEnd: boolean;
	/** Whether there is overflow on the block start side. */
	overflowYStart: boolean;
	/** Whether there is overflow on the block end side. */
	overflowYEnd: boolean;
	/** Whether the scrollbar corner is hidden. */
	cornerHidden: boolean;
}

/** The state of ScrollArea.Viewport: the root's. */
export interface ScrollAreaViewportState extends ScrollAreaRootState {}

/** The state of ScrollArea.Content: the root's. */
export interface ScrollAreaContentState extends ScrollAreaRootState {}

/** The state of ScrollArea.Scrollbar: the root's, with its axis and the hover. */
export interface ScrollAreaScrollbarState extends ScrollAreaRootState {
	/** Whether the scroll area is being hovered. */
	hovering: boolean;
	/** Whether the scrollbar's axis is being scrolled. */
	scrolling: boolean;
	/** The orientation of the scrollbar. */
	orientation: Orientation;
}

/** The state of ScrollArea.Thumb. */
export interface ScrollAreaThumbState {
	/** Whether the thumb's axis is being scrolled. */
	scrolling: boolean;
	/** The component orientation. */
	orientation: Orientation;
}

/** The state of ScrollArea.Corner: none. */
export interface ScrollAreaCornerState {}

/** The threshold before the overflow edge attributes apply: one for all edges, or per edge. */
export type OverflowEdgeThreshold =
	| number
	| Partial<{ xStart: number; xEnd: number; yStart: number; yEnd: number }>;

/** A width and a height, in pixels. */
export interface Size {
	readonly width: number;
	readonly height: number;
}

/** Whether each scrollbar (and the corner between them) has nothing to scroll. */
export interface ScrollAreaHidden {
	readonly x: boolean;
	readonly y: boolean;
	readonly corner: boolean;
}

/** Whether the content overflows past each edge (beyond its threshold). */
export interface OverflowEdges {
	readonly xStart: boolean;
	readonly xEnd: boolean;
	readonly yStart: boolean;
	readonly yEnd: boolean;
}

/** One threshold per edge. */
export interface EdgeThresholds {
	readonly xStart: number;
	readonly xEnd: number;
	readonly yStart: number;
	readonly yEnd: number;
}

/** What the platform measured of a scrollbar: its box and the padding along its axis. */
export interface ScrollbarMetrics {
	/** The scrollbar's size across its axis (a vertical one's width). */
	readonly crossSize: number;
	/** The scrollbar's size along its axis (a vertical one's height): the track. */
	readonly trackSize: number;
	/** Its padding at both ends of its axis. */
	readonly padding: number;
}

/** What the platform measured of a scroll area, for one geometry pass. */
export interface ScrollAreaMetrics {
	/**
	 * How close to an edge a scroll offset counts as at it: fractional positions never quite reach
	 * the end. 0 where offsets are whole, as in a terminal's cells.
	 * @default 1
	 */
	readonly edgeTolerance?: number | undefined;
	readonly scrollHeight: number;
	readonly scrollWidth: number;
	readonly clientHeight: number;
	readonly clientWidth: number;
	readonly scrollTop: number;
	readonly scrollLeft: number;
	readonly rtl: boolean;
	readonly scrollbarY: ScrollbarMetrics | null;
	readonly scrollbarX: ScrollbarMetrics | null;
	/** The vertical thumb's margin along its axis (`null` without a thumb). */
	readonly thumbYMargin: number | null;
	/** The horizontal thumb's margin along its axis (`null` without a thumb). */
	readonly thumbXMargin: number | null;
}

/** Where a thumb goes: its offset along the track, and its size while overscrolling. */
export interface ThumbPlacement {
	readonly offset: number;
	/** The shrunk size while the viewport overscrolls (rubber band), else `null` (resting size). */
	readonly overscrollSize: number | null;
}

/** One geometry pass: settled values for the store, per-frame values for the elements. */
export interface ScrollGeometry {
	readonly hidden: ScrollAreaHidden;
	readonly thumbSize: Size;
	readonly cornerSize: Size;
	readonly overflowEdges: OverflowEdges;
	/** The distance to each edge in pixels: x start, x end, y start, y end. */
	readonly overflowOffsets: readonly [number, number, number, number];
	/** The vertical thumb's placement (`null` without a vertical scrollbar and thumb). */
	readonly thumbY: ThumbPlacement | null;
	/** The horizontal thumb's placement, from the inline start (`null` without one). */
	readonly thumbX: ThumbPlacement | null;
}

/** The track a thumb moves along, as measured. */
export interface TrackMetrics {
	/** The track's length along its axis. */
	readonly trackSize: number;
	/** The thumb's length along the axis. */
	readonly thumbSize: number;
	/** The track's padding at both ends. */
	readonly padding: number;
	/** The thumb's margin along the axis. */
	readonly margin: number;
	/** The viewport's scrollable size along the axis. */
	readonly scrollableSize: number;
	/** The viewport's visible size along the axis. */
	readonly viewportSize: number;
}

/** Where a thumb drag started, kept from its first press to its release. */
export interface ThumbDrag {
	readonly pointerId: number;
	readonly orientation: Orientation;
	readonly startX: number;
	readonly startY: number;
	readonly startScrollTop: number;
	readonly startScrollLeft: number;
}

/** The parts whose elements the scroll area's wiring measures. */
export type ScrollAreaPart =
	| "viewport"
	| "scrollbarY"
	| "scrollbarX"
	| "thumbY"
	| "thumbX"
	| "corner";

/** The ScrollArea.Root props the store reads. */
export interface ScrollAreaStoreProps {
	/** The threshold in pixels before the overflow edge attributes apply. */
	readonly overflowEdgeThreshold?: OverflowEdgeThreshold | undefined;
}

/** What a scroll area is given once, when it is built. */
export interface ScrollAreaStoreDeps<T extends PlatformTypes> {
	/** The root's generated id, the prefix of the viewport's and scrollbars' `data-id`. */
	readonly rootId: string;
	/** The platform: its scheduler times how long a scroll shows. */
	readonly platform: Pick<Platform<T>, "scheduler">;
}

/** What the platform knows when a thumb drag (or a track press) starts. */
export interface ThumbDragFacts {
	/** Whether the thumb of the drag already running still holds its pointer. */
	readonly activeHeld: boolean;
}
