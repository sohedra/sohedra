import type { ParsedKey } from "@opentui/core";

/** What the key map reads of a key OpenTUI parsed: its name and the modifiers held. */
export type KeyPress = Pick<ParsedKey, "name" | "shift" | "ctrl" | "option" | "super">;
