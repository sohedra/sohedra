import { untrack } from "svelte";

import {
	type Orientation,
	type Platform,
	type PlatformTypes,
	type Point,
	type PointerType,
	Timeout,
} from "../../foundation/kernel/index.js";
import { normalizeOverflowEdgeThreshold, SCROLL_TIMEOUT } from "./scroll-area-rules.js";
import type {
	EdgeThresholds,
	OverflowEdges,
	OverflowEdgeThreshold,
	ScrollAreaHidden,
	ScrollAreaPart,
	ScrollAreaRootState,
	ScrollAreaScrollbarState,
	ScrollAreaThumbState,
	ScrollGeometry,
	Size,
	ThumbDrag,
} from "./scroll-area-types.js";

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
	readonly platform: Platform<T>;
}

/** What the platform knows when a thumb drag (or a track press) starts. */
export interface ThumbDragInput {
	/** Whether the thumb of the drag already running still holds its pointer. */
	readonly activeHeld: boolean;
}

/** How long after the last scroll event a scroll counts as settled, in milliseconds. */
const SCROLL_END_DELAY = 100;

const ZERO_SIZE: Size = { width: 0, height: 0 };
const NO_EDGES: OverflowEdges = { xStart: false, xEnd: false, yStart: false, yEnd: false };
const ALL_HIDDEN: ScrollAreaHidden = { x: true, y: true, corner: true };

/** `next` unless it holds the same values as `previous`, so an unchanged measurement is a no-op. */
function pick<V extends object>(previous: V, next: V): V {
	for (const key in next) {
		if (previous[key] !== next[key]) {
			return next;
		}
	}
	return previous;
}

/**
 * A scroll area: which scrollbars show, the thumb and corner sizes, the overflow at each edge,
 * whether it is hovered or being scrolled, and the thumb drag in progress. The platform measures
 * the viewport and scrolls it; per-frame positions (the thumbs' offsets, the edge distances) go
 * straight to its elements, and only settled values come here.
 */
export class ScrollAreaStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ScrollAreaStoreProps;
	/** The root's generated id, the prefix of the viewport's and scrollbars' `data-id`. */
	readonly rootId: string;

	// 2. Owned objects
	readonly #scrollXTimeout: Timeout;
	readonly #scrollYTimeout: Timeout;
	readonly #scrollEndTimeout: Timeout;

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor.
	#hovering = $state(false);
	#scrollingX = $state(false);
	#scrollingY = $state(false);
	#touchModality = $state(false);
	#measuredOnce = $state(false);
	#cornerSize: Size = $state.raw(ZERO_SIZE);
	#thumbSize: Size = $state.raw(ZERO_SIZE);
	#overflowEdges: OverflowEdges = $state.raw(NO_EDGES);
	#hidden: ScrollAreaHidden = $state.raw(ALL_HIDDEN);
	// Nothing renders these: the last position a user scroll reported (which axis moved), whether
	// scrolls count as code's until the user interacts with the viewport, the drag in progress, and
	// the parts' elements as their wiring registers them.
	#scrollPosition: Point = { x: 0, y: 0 };
	#programmaticScroll = true;
	#drag: ThumbDrag | null = null;
	#elements: Record<ScrollAreaPart, T["element"] | null> = {
		viewport: null,
		scrollbarY: null,
		scrollbarX: null,
		thumbY: null,
		thumbX: null,
		corner: null,
	};

	/** The overflow edge thresholds, one non-negative number per edge. */
	readonly overflowEdgeThreshold: EdgeThresholds = $derived.by(() =>
		normalizeOverflowEdgeThreshold(this.#props().overflowEdgeThreshold),
	);

	/** The state of the Root, the Viewport and the Content. */
	readonly state: ScrollAreaRootState = $derived.by(() => ({
		scrolling: this.#scrollingX || this.#scrollingY,
		hasOverflowX: !this.#hidden.x,
		hasOverflowY: !this.#hidden.y,
		overflowXStart: this.#overflowEdges.xStart,
		overflowXEnd: this.#overflowEdges.xEnd,
		overflowYStart: this.#overflowEdges.yStart,
		overflowYEnd: this.#overflowEdges.yEnd,
		cornerHidden: this.#hidden.corner,
	}));

	/** Pure: reads no context. */
	constructor(props: () => ScrollAreaStoreProps, deps: ScrollAreaStoreDeps<T>) {
		this.#props = props;
		this.rootId = deps.rootId;
		this.#scrollXTimeout = new Timeout(deps.platform.scheduler);
		this.#scrollYTimeout = new Timeout(deps.platform.scheduler);
		this.#scrollEndTimeout = new Timeout(deps.platform.scheduler);
	}

	/** Whether a non-touch pointer is over the scroll area. */
	get hovering(): boolean {
		return this.#hovering;
	}

	/** Whether the horizontal axis is being scrolled. */
	get scrollingX(): boolean {
		return this.#scrollingX;
	}

	/** Whether the vertical axis is being scrolled. */
	get scrollingY(): boolean {
		return this.#scrollingY;
	}

	/** Whether the last pointer in the scroll area was a touch. */
	get touchModality(): boolean {
		return this.#touchModality;
	}

	/** Whether the viewport has been measured once: scrollbars and thumbs stay invisible until then. */
	get measuredOnce(): boolean {
		return this.#measuredOnce;
	}

	/** The corner's size: the scrollbars' widths while both show, else zero. */
	get cornerSize(): Size {
		return this.#cornerSize;
	}

	/** The thumbs' resting sizes. */
	get thumbSize(): Size {
		return this.#thumbSize;
	}

	/** Which axes, and the corner, have nothing to scroll. */
	get hidden(): ScrollAreaHidden {
		return this.#hidden;
	}

	/** Whether the content overflows each edge beyond its threshold. */
	get overflowEdges(): OverflowEdges {
		return this.#overflowEdges;
	}

	/** Whether the viewport is a tab stop: only while it has something to scroll. */
	get viewportFocusable(): boolean {
		return !(this.#hidden.x && this.#hidden.y);
	}

	/** The thumb drag in progress, if any. */
	get drag(): ThumbDrag | null {
		return this.#drag;
	}

	/** A part's element, `null` while it isn't mounted. */
	element(part: ScrollAreaPart): T["element"] | null {
		return this.#elements[part];
	}

	/** Whether the axis of `orientation` is being scrolled. */
	scrolling(orientation: Orientation): boolean {
		return orientation === "vertical" ? this.#scrollingY : this.#scrollingX;
	}

	/** Whether the scrollbar of `orientation` renders: while its axis overflows, or kept mounted. */
	scrollbarRendered(orientation: Orientation, keepMounted: boolean): boolean {
		return keepMounted || !(orientation === "vertical" ? this.#hidden.y : this.#hidden.x);
	}

	/** The state of the scrollbar of `orientation`. */
	scrollbarState(orientation: Orientation): ScrollAreaScrollbarState {
		return {
			...this.state,
			hovering: this.#hovering,
			scrolling: this.scrolling(orientation),
			orientation,
		};
	}

	/** The state of the thumb of `orientation`. */
	thumbState(orientation: Orientation): ScrollAreaThumbState {
		return { scrolling: this.scrolling(orientation), orientation };
	}

	/** The drag `pointerId` runs, if it runs one. */
	dragOf(pointerId: number): ThumbDrag | null {
		return this.#drag?.pointerId === pointerId ? this.#drag : null;
	}

	// 4. Intents
	/** A part's element mounted (`element`) or unmounted (`null`). */
	setElement = (part: ScrollAreaPart, element: T["element"] | null): void => {
		this.#elements[part] = element;
	};

	/**
	 * The viewport scrolled to `position` by a user: the axes that moved show as scrolling until
	 * scrolling has paused for a while.
	 */
	scrolled = (position: Point): void => {
		const offsetX = position.x - this.#scrollPosition.x;
		const offsetY = position.y - this.#scrollPosition.y;
		this.#scrollPosition = position;
		if (offsetY !== 0) {
			this.#startScrolling("vertical");
		}
		if (offsetX !== 0) {
			this.#startScrolling("horizontal");
		}
	};

	/** A drag moved the thumb of `orientation`. */
	dragged = (orientation: Orientation): void => this.#startScrolling(orientation);

	/**
	 * The viewport fired a scroll event. It counts as the user's while the user interacted with the
	 * viewport recently, and always on touch: a touch that catches a momentum scroll may fire no
	 * other event. Scrolls count as code's again once they have paused.
	 */
	viewportScrolled = (position: Point): void => {
		if (this.#touchModality || !this.#programmaticScroll) {
			this.scrolled(position);
		}
		this.#scrollEndTimeout.start(SCROLL_END_DELAY, () => {
			this.#programmaticScroll = true;
		});
	};

	/** The user interacted with the viewport (wheel, pointer, key): its next scrolls are theirs. */
	userInteracted = (): void => {
		this.#programmaticScroll = false;
	};

	/** A pointer entered or moved over the root; only a non-touch pointer hovers. */
	pointerMoved = (pointerType: PointerType, insideRoot: boolean): void => {
		this.#touchModality = pointerType === "touch";
		if (pointerType !== "touch") {
			this.#hovering = insideRoot;
		}
	};

	/** A pointer pressed in the root. */
	pointerPressed = (pointerType: PointerType): void => {
		this.#touchModality = pointerType === "touch";
	};

	/** The pointer left the root. */
	pointerLeft = (): void => {
		this.#hovering = false;
	};

	/** The viewport was already hovered when it mounted (no `pointerenter` comes then). */
	hoveredOnMount = (): void => {
		this.#hovering = true;
	};

	/**
	 * Applies a geometry pass's settled values; the first one makes the scrollbars visible.
	 * `hasCorner`: whether a corner is rendered (its size is only tracked then). A value equal to
	 * the current one changes nothing.
	 */
	measured = (geometry: ScrollGeometry | null, hasCorner: boolean): void => {
		untrack(() => {
			this.#measuredOnce = true;
			if (!geometry) {
				return;
			}
			this.#thumbSize = pick(this.#thumbSize, geometry.thumbSize);
			if (hasCorner) {
				this.#cornerSize = pick(this.#cornerSize, geometry.cornerSize);
			}
			this.#hidden = pick(this.#hidden, geometry.hidden);
			this.#overflowEdges = pick(this.#overflowEdges, geometry.overflowEdges);
		});
	};

	/**
	 * A primary press on a thumb or its track starts a drag, unless one is running whose thumb still
	 * holds its pointer. A drag whose release never came (its pointer capture was dropped) is
	 * replaced. Returns whether the drag started.
	 */
	startDrag = (drag: ThumbDrag, input: ThumbDragInput): boolean => {
		if (this.#drag !== null && input.activeHeld) {
			return false;
		}
		this.#drag = drag;
		return true;
	};

	/**
	 * The drag of `pointerId` ended (released, canceled, or a move without the button held). Its
	 * axis stops showing as scrolling at once. Returns the ended drag, `null` when `pointerId` runs
	 * none.
	 */
	endDrag = (pointerId: number): ThumbDrag | null => {
		const drag = this.dragOf(pointerId);
		if (!drag) {
			return null;
		}
		this.#drag = null;
		if (drag.orientation === "vertical") {
			this.#scrollYTimeout.clear();
			this.#scrollingY = false;
		} else {
			this.#scrollXTimeout.clear();
			this.#scrollingX = false;
		}
		return drag;
	};

	#startScrolling(orientation: Orientation): void {
		const vertical = orientation === "vertical";
		if (vertical) {
			this.#scrollingY = true;
			this.#scrollYTimeout.start(SCROLL_TIMEOUT, () => (this.#scrollingY = false));
		} else {
			this.#scrollingX = true;
			this.#scrollXTimeout.start(SCROLL_TIMEOUT, () => (this.#scrollingX = false));
		}
	}

	// 5. Lifetime
	/** Clears the scrolling timers when the root unmounts. Called once by ScrollArea.Root. */
	connect(): void {
		// The scrolling timers never outlive the root.
		$effect(() => () => {
			this.#scrollXTimeout.clear();
			this.#scrollYTimeout.clear();
			this.#scrollEndTimeout.clear();
		});
	}
}
