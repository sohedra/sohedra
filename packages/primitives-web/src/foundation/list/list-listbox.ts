import type { Props } from "../kernel/index.js";
import { DISABLE_SCROLLBAR_CLASS_NAME } from "../kernel/index.js";

// The style of a listbox that scrolls itself while its popup is aligned with the trigger.
const SCROLLING_STYLE =
	"position: relative; max-height: 100%; overflow-x: hidden; overflow-y: auto";

/** What the element holding a list popup's items reads of its list. */
export interface ListboxView {
	/** The listbox's id. */
	readonly listId: string;
	readonly multiple: boolean;
	readonly readOnly: boolean;
	/** Whether the listbox scrolls itself: its popup is aligned with the trigger. */
	readonly scrolling: boolean;
	/** Whether it hides its native scrollbar (the scrollbar style must be attached). */
	readonly hidesScrollbar: boolean;
}

/** The props of the element holding a list popup's items: its role, ARIA, id and scrolling style. */
export function listboxProps(view: ListboxView): Props {
	return {
		role: "listbox",
		"aria-multiselectable": view.multiple || undefined,
		"aria-readonly": view.readOnly || undefined,
		id: view.listId,
		style: view.scrolling ? SCROLLING_STYLE : undefined,
		class: view.hidesScrollbar ? DISABLE_SCROLLBAR_CLASS_NAME : undefined,
	};
}
