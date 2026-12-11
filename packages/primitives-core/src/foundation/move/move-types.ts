import type { Orientation } from "../kernel/index.js";

/**
 * What an input means, whatever made it: an arrow, Home or End, Page Up or Down on a keyboard, or a
 * terminal's key. The arrows stay physical (`left` is left in right-to-left text too); a rule turns
 * them into a step along an orientation.
 */
export type Move = "left" | "right" | "up" | "down" | "first" | "last" | "pageUp" | "pageDown";

/** A modifier held with a move, by its field on `MoveInput`. */
export type MoveModifier = "shiftKey" | "ctrlKey" | "altKey" | "metaKey";

/** A move with the modifiers held while it was made. */
export interface MoveInput extends Readonly<Record<MoveModifier, boolean>> {
	readonly move: Move;
}

/** The axes a move steps along: one, or both. */
export type MoveAxes = Orientation | "both";

/** Where a move goes along its axes: one item on, one back, or to either end. */
export type MoveStep = "forward" | "backward" | "first" | "last";
