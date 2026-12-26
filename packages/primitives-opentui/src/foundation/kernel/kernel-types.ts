import type { KeyEvent, MouseEvent } from "@opentui/core";
import type { PlatformTypes, TextDirection } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import type { Snippet } from "svelte";

/**
 * The terminal's types for core: the binding's elements, and OpenTUI's key and mouse events,
 * unnamed by reason (`undefined` when nothing native caused a change).
 */
export interface OpenTUITypes extends PlatformTypes {
	element: OpenTUIElement;
	events: { none: KeyEvent | MouseEvent | undefined };
	reasons: never;
}

/** The text direction `useDirection` reads: `current` follows the nearest DirectionProvider. */
export interface DirectionValue {
	/** The reading direction of the text, `'ltr'` outside any DirectionProvider. */
	readonly current: TextDirection;
}

/**
 * Props shared by every part: its element's options, and `children`, given the part's state. A
 * terminal has no styling attributes, so the state reaches the content instead.
 */
export type SohedraComponentProps<Attributes, State> = Omit<Attributes, "children"> & {
	/** The part's content, given the part's state. */
	children?: Snippet<[{ state: State }]> | undefined;
};
