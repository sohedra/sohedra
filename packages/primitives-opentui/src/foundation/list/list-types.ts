import type { MouseEvent } from "@opentui/core";
import type { OrderedItems } from "@sohedra/primitives-core/foundation/collection";
import type { ListNavigation, ListTriggerPress } from "@sohedra/primitives-core/foundation/list";
import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { ItemOwnFacts } from "../collection/index.js";
import type { OpenTUITypes, Props } from "../kernel/index.js";

/** What a popup list's wiring reads of its popup. A part hands its store over as it is. */
export interface ListView {
	/** The list's navigation in core. */
	readonly listNavigation: ListNavigation<OpenTUITypes>;
	/** The items. */
	readonly collection: Pick<OrderedItems<OpenTUITypes>, "elements" | "indexOf">;
	/** The list's popup, which takes focus when no item has it, and the trigger it is anchored to. */
	readonly popup: {
		readonly popupElement: OpenTUIElement | null;
		readonly anchorElement: OpenTUIElement | null;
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
	readonly attach: (element: OpenTUIElement) => () => void;
}

/** What an item tells `useItemPress`, from its options function. */
export interface ItemPressOptions {
	/** Whether a press does nothing. */
	readonly disabled: boolean;
}

/** What `useItemPress` returns, for the item's element. */
export interface ItemPress {
	/** Hands the element over, for `attachmentProps`. */
	readonly attach: (element: OpenTUIElement) => () => void;
	/** Goes before the button's in the part's `after`. */
	readonly after: (merged: Props) => Props;
}

/** What a list popup's trigger press reads. A part hands its stores over as they are. */
export interface ListTriggerPressView {
	readonly popup: PopupView<OpenTUITypes>;
	readonly triggerElement: OpenTUIElement | null;
	/** The trigger that the open change names, where it is another element than the pressed one. */
	changeTrigger?(): OpenTUIElement | null;
	/** The open state a press asks for, read as it starts; `null` refuses the press. */
	pressOpen(press: ListTriggerPress): boolean | null;
	/** The release of a press that opened the popup: `outside` the trigger and the popup. */
	releasePress(event: MouseEvent, source: { readonly outside: boolean }): unknown;
	/** A menu's press-and-release gesture, which hears the release also once the popup has closed. */
	readonly gesture?: ListTriggerPressGesture | undefined;
}

/** A menu's press-and-release gesture on its trigger. */
export interface ListTriggerPressGesture {
	/** What a mouse press acts on now: a menubar's open trigger closes its menu with the whole click. */
	pressEvent(): ListTriggerPress["press"];
	/** The mouse pressed the trigger. Returns whether its release is awaited. */
	pressBegan(): boolean;
}
