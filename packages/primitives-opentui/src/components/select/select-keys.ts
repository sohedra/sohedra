import type { KeyEvent } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { SelectStore } from "@sohedra/primitives-core/select";

import { typeaheadKeyDown } from "../../foundation/collection/index.js";
import type { OpenTUITypes } from "../../foundation/kernel/index.js";
import { listPopupKeyDown } from "../../foundation/list/index.js";

/** What a key in the select's popup does, wherever focus is in it: typing jumps to an item, others move. */
export function selectPopupKeyDown(select: SelectStore<OpenTUITypes>, event: KeyEvent): void {
	// An item's or a control's own handler may have prevented it.
	if ((event as SohedraEvent<KeyEvent>).sohedraHandlerPrevented) return;
	// A Space that pressed what has focus is no part of a name.
	const isPress = event.name === "space" && event.defaultPrevented && !select.typing;
	if (!isPress) typeaheadKeyDown(select, event);
	// Also for a key that typed: the list learns that the keys lead, and scrolls to what they find.
	listPopupKeyDown(select, event);
}
