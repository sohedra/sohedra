import type { Props } from "../kernel/index.js";
import { DISABLE_SCROLLBAR_CLASS_NAME } from "../kernel/index.js";
import type { ListboxView } from "./list-types.js";

// The style of a listbox that scrolls itself while its popup is aligned with the trigger.
const SCROLLING_STYLE =
	"position: relative; max-height: 100%; overflow-x: hidden; overflow-y: auto";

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
