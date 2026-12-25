import type { PlatformTypes, TextDirection } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxEvent, LynxElement } from "@sohedra/svelte-lynx";
import type { Snippet } from "svelte";

/** Lynx's types for core: the binding's background nodes, and its events unnamed by reason. */
export interface LynxTypes extends PlatformTypes {
	element: LynxElement;
	events: { none: unknown };
	reasons: never;
}

/** The text direction `useDirection` reads: `current` follows the nearest DirectionProvider. */
export interface DirectionValue {
	/** The reading direction of the text, `'ltr'` outside any DirectionProvider. */
	readonly current: TextDirection;
}

/** A box in page coordinates. */
export interface PageRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** A tap as the binding hands it to one listener: a copy of its own. */
export interface SentTap {
	readonly type: string;
	readonly timestamp: number;
	readonly target: { readonly uid?: unknown } | null;
}

/** Props shared by every part on an element: its attributes, and `children`, given its state. */
export type SohedraComponentProps<Attributes, State> = Omit<Attributes, "children"> & {
	/** The part's content, given the part's state. */
	children?: Snippet<[{ state: State }]> | undefined;
};

/** The props `useFocusRecord` puts on a focusable part's element. */
export interface FocusRecordProps {
	/** Records that focus moved to the element. */
	readonly onfocus: (event: LynxEvent) => void;
	/** Records that focus left the element, for a place Lynx doesn't say. */
	readonly onblur: () => void;
}

/** What Lynx reported of the page. */
export interface PageFacts {
	/** The page's scrolling root, once Lynx reported it. */
	element: LynxElement | null;
	width: number;
	height: number;
	/** How many times it has scrolled. */
	scrolls: number;
}
