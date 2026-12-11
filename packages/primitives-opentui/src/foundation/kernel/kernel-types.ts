import type { KeyEvent, MouseEvent } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/opentui/elements";
import type { PlatformTypes } from "@sohedra/primitives-core/foundation/kernel";

/**
 * The terminal's types for core: the binding's elements, and OpenTUI's key and mouse events,
 * unnamed by reason (`undefined` when nothing native caused a change).
 */
export interface OpenTUITypes extends PlatformTypes {
	element: OpenTUIElement;
	events: { none: KeyEvent | MouseEvent | undefined };
	reasons: never;
}
