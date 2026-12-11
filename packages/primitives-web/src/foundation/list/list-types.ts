import type { OrderedItems } from "@sohedra/primitives-core/foundation/collection";
import type {
	FieldControlLink,
	FieldRootView,
	LabelableView,
} from "@sohedra/primitives-core/foundation/form";
import type { UserChanges, Bound } from "@sohedra/primitives-core/foundation/kernel";
import type { ListTriggerPress, ListNavigation } from "@sohedra/primitives-core/foundation/list";
import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { HTMLInputAttributes } from "svelte/elements";

import type { WebTypes, Props } from "../kernel/index.js";

/** What a list's hidden inputs read of its value. The names are the value store's own. */
export interface ListHiddenInputSelection {
	readonly link: FieldControlLink<WebTypes>;
	readonly multiple: boolean;
	readonly hasSelectedValue: boolean;
	/** The single input's value. */
	readonly serializedValue: string;
	/** The single input's default, which the browser's own form reset restores. */
	readonly serializedDefaultValue: string;
	/** The values a multiple list submits, one input each. */
	readonly serializedValues: readonly string[];
	/** The user's accepted changes: each one fires `input` and `change` on the input. */
	readonly userChanges: UserChanges;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** What a list's hidden inputs read of its store. A part hands its store over as it is. */
export interface ListHiddenInputView {
	readonly field: FieldRootView<WebTypes>;
	readonly labelable: LabelableView;
	readonly selection: ListHiddenInputSelection;
	readonly collection: { label(index: number): string | undefined };
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly required: boolean;
	/** The submitted name. */
	readonly formName: string | undefined;
	/**
	 * The list's own name when another input submits the value under it (an autocomplete's): the
	 * single input stays form-ready for it. `formName` when unset.
	 */
	readonly ownName?: string | undefined;
	/** The single input's id, for a native label. */
	readonly hiddenInputId: string | undefined;
	/** The trigger, which takes the focus a form gives the input. */
	readonly triggerElement: Element | null;
	/**
	 * Mounts the items, hidden, so `text`, set from outside, can be matched against their labels.
	 * A list may skip it when its data already names the text.
	 */
	forceMountItems(text: string): void;
	/**
	 * A text was set on the input from outside: `false` when the input must show the store's
	 * value again. `labelAt` reads an item's rendered label.
	 */
	inputText(text: string, labelAt: (index: number) => string | undefined, event: Event): boolean;
}

/** What `useListHiddenInput` reads, from the part's options function. */
export interface ListHiddenInputOptions {
	/** The `form` prop: the form the inputs belong to, by id. */
	readonly form: string | undefined;
	/** The `autoComplete` prop. */
	readonly autoComplete: HTMLInputAttributes["autocomplete"] | undefined;
	/** `bind:inputRef`: the single input. */
	readonly inputRef: Bound<HTMLInputElement | null | undefined>;
}

/** What `useListHiddenInput` returns. */
export interface ListHiddenInput {
	/** For the single input, which holds the value for forms and native validation. */
	readonly input: HTMLInputAttributes;
	/** The values a named multiple list submits, one input each. */
	readonly values: readonly string[];
	/** For each input of {@link values}, which takes its value beside these. */
	readonly each: HTMLInputAttributes;
}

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

/** What a list popup's trigger press reads. A part hands its stores over as they are. */
export interface ListTriggerPressView {
	/** The popup, read at each use: a detached trigger's follows its handle to the Root. */
	readonly popup: PopupView<WebTypes>;
	readonly triggerElement: Element | null;
	/** The open state a press asks for, read when it starts; `null` refuses the press. */
	pressOpen(press: ListTriggerPress): boolean | null;
	/**
	 * The element an open change names as its trigger: the pressed trigger when unset. A combobox
	 * names its reference element, which its popup is registered and anchored to.
	 */
	changeTrigger?(pressed: HTMLElement): Element | null;
	/**
	 * The release of a press that opened the popup: `outside` the trigger, its bounds and the
	 * popup. Unused with a `gesture`, which hears releases itself.
	 */
	releasePress?(event: MouseEvent, source: { readonly outside: boolean }): unknown;
	/** A menu's press-and-release gesture, in place of the wait for a release above. */
	readonly gesture?: ListTriggerPressGesture | undefined;
}

/**
 * A menu's press-and-release gesture on its trigger: when a press acts, and the release, heard on
 * the window after every handler in the document (an item's included).
 */
export interface ListTriggerPressGesture {
	/** The event a pointer press acts on now: a menubar's open trigger closes on `click`. */
	pressEvent(): "mousedown" | "click";
	/** Whether the `click` that ends this press is ignored, read as the press starts. */
	ignoresClick(): boolean;
	/** A pointer pressed the trigger; returns whether its release is awaited. */
	pressBegan(): boolean;
	/** Whether a release is awaited with no press on the trigger (a hover opened the popup). */
	readonly awaitsRelease: boolean;
	/**
	 * The release: on the trigger or in the popup, within the trigger's bounds, and in the menu
	 * tree `rootOwnerId`.
	 */
	released(
		event: MouseEvent,
		source: {
			readonly insideTriggerOrPopup: boolean;
			readonly withinTriggerBounds: boolean;
			readonly rootOwnerId: string | null;
		},
	): void;
}

/** What `useListTriggerPress` returns. */
export interface ListTriggerPressProps {
	/** The press handlers, for an enabled trigger. */
	readonly press: Props;
	/** The `mousedown` that waits for the release of a press that opens the popup. */
	readonly release: Props;
}

/** What a popup list's wiring reads of its popup. A part hands its store over as it is. */
export interface ListView {
	/** The list's navigation in core. */
	readonly listNavigation: ListNavigation<WebTypes>;
	/** The items. */
	readonly collection: Pick<OrderedItems<WebTypes>, "elements" | "indexOf">;
	/**
	 * The list's popup: its element, whose focus element takes focus when no item holds it, and
	 * the trigger it is anchored to.
	 */
	readonly popup: { readonly popupElement: Element | null; readonly anchorElement: Element | null };
}

/** What an item tells `useListItem`, from its options function. */
export interface ListItemOptions {
	/** The text typeahead matches: the item's text content when unset. */
	readonly label: string | undefined;
}
