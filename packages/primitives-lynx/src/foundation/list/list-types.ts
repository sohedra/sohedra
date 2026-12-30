import type { OrderedItems } from "@sohedra/primitives-core/foundation/collection";
import type { ListNavigation, ListTriggerPress } from "@sohedra/primitives-core/foundation/list";
import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { LynxElement, LynxMouseEvent } from "@sohedra/svelte-lynx";

import type { ItemOwnFacts } from "../collection/index.js";
import type { LynxTypes, Props } from "../kernel/index.js";

/** What a popup list's wiring reads of its popup. A part hands its store over as it is. */
export interface ListView {
	/** The list's navigation in core. */
	readonly listNavigation: ListNavigation<LynxTypes>;
	/** The items. */
	readonly collection: Pick<OrderedItems<LynxTypes>, "elements" | "indexOf">;
	/** The list's popup, which takes focus when no item has it, and the trigger it is anchored to. */
	readonly popup: {
		readonly popupElement: LynxElement | null;
		readonly anchorElement: LynxElement | null;
	};
}

/** What an item tells `useListItem`, from its options function. */
export interface ListItemOptions extends ItemOwnFacts {
	/** Its place in the Tab order: `0` for the highlighted item. */
	readonly tabIndex: 0 | -1;
}

/** What `useListItem` returns, for the item's element. */
export interface ListItem {
	/** What moves the highlight. */
	readonly props: Props;
	/** Hands the element over, for `attachmentProps`. */
	readonly attach: (element: LynxElement) => void;
}

/** What an item tells `useItemPress`, from its options function. */
export interface ItemPressOptions {
	/** Whether a press does nothing. */
	readonly disabled: boolean;
}

/** What `useItemPress` returns, for the item's element. */
export interface ItemPress {
	/** Hands the element over, for `attachmentProps`. */
	readonly attach: (element: LynxElement) => void;
	/** Goes before the button's in the part's `after`. */
	readonly after: (merged: Props) => Props;
}

/** What a List part tells `useListReveal`, from its options function. */
export interface ListRevealOptions {
	/** Whether something was selected as the list opened. */
	readonly hasSelected: boolean;
	/** Whether the popup has its place: a list without a popup has one from the start. */
	readonly isPlaced: boolean;
	/** The item to open at, once the list is laid out. */
	readonly selectedElement: () => LynxElement | null;
}

/** What a popup list's trigger press reads of its component. */
export interface ListTriggerPressView {
	readonly popup: PopupView<LynxTypes>;
	readonly triggerElement: LynxElement | null;
	/** The trigger that the open change names, where it is another element than the pressed one. */
	changeTrigger?(): LynxElement | null;
	/** The open state a press asks for, read as it starts; `null` refuses the press. */
	pressOpen(press: ListTriggerPress): boolean | null;
	/** The press that opened the popup was released outside the trigger, the popup and those nested in it. */
	releasePress(event: LynxMouseEvent): unknown;
}
