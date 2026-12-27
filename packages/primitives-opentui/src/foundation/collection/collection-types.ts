import type { KeyEvent } from "@opentui/core";
import type { KeyFacts } from "@sohedra/primitives-core/foundation/kernel";

/** What the terminal can't read off an item's box, so its part says. */
export interface ItemOwnFacts {
	/** Whether the item is disabled. */
	readonly disabled: boolean;
	/** Whether focus passes it over: a disabled item that takes none. */
	readonly unfocusable?: boolean | undefined;
	/** The text typeahead matches: what the item shows when not given. */
	readonly label: string | undefined;
	/** Whether the item is its component's active one (the selected tab). */
	readonly active?: boolean | undefined;
}

/** What typing to jump to an item reads of the component. A part hands its store over as it is. */
export interface TypeaheadView {
	/** A key went down on the trigger or the popup: returns whether to stop it. */
	typeaheadKeyDown(input: KeyFacts, event: KeyEvent): boolean;
}
