// What every popup interaction reads of a popup and asks of it: the base each unit's view of a
// popup adds to (`DismissPopupView`, `FocusPopupView`, `HoverPopupView`, `PositionPopupView`). A
// popup store has these members as they are.

import type {
	AnyPlatformEvent,
	ChangeEventDetails,
	Emitter,
	InteractionEventType,
	OpenChangeDetails,
	PlatformTypes,
	Scheduler,
	TreeService,
} from "../kernel/index.js";
import type { TransitionStatus } from "../presence/index.js";
import type { PopupTree } from "./popup-base-tree.js";

/** What the platform knows about an open change, passed with it. */
export interface OpenChangeSource {
	/**
	 * The interaction that caused the change, in core's vocabulary (a tap is `click`): whether it
	 * came from a press or a hover. `imperative-action` for a handle's change; none for a change
	 * without an event or with one core doesn't interpret.
	 */
	readonly eventType?: InteractionEventType | undefined;
	/** The trigger's id when the store may not know the element (a handle's other root). */
	readonly triggerId?: string | undefined;
	/**
	 * Whether a press came without a pointer gesture (a key, assistive technology or a script): a
	 * popup that opens on press skips its transitions for it.
	 */
	readonly keyboardClick?: boolean | undefined;
	/** The pointer type of the `click` that caused the change (`touch` for a tap's), if one did. */
	readonly pointerType?: string | undefined;
}

/** A popup's own events: open changes, which its focus and hover interactions follow. */
export type PopupEvents<T extends PlatformTypes = PlatformTypes> = {
	openchange: OpenChangeDetails<T>;
};

/** What every popup interaction reads of a popup, and the open change it asks for. */
export interface PopupBaseView<T extends PlatformTypes = PlatformTypes> {
	/** The tree of nested popups: an open child keeps its parent open and answers first. */
	readonly tree: PopupTree<T> | null;
	/** The popup's node in {@link tree}. */
	readonly nodeId: string | undefined;
	readonly platform: { readonly scheduler: Scheduler; readonly tree: TreeService<T> };
	readonly open: boolean;
	/** Whether the popup is in the document: open, or closing. */
	readonly mounted: boolean;
	/** `ending` while the popup's close transition runs. */
	readonly transitionStatus: TransitionStatus;
	/** The event that opened the popup. */
	readonly openEvent: AnyPlatformEvent<T> | undefined;
	/** The kind of event that opened the popup: a hover never closes a click-opened one. */
	readonly openEventType: InteractionEventType | undefined;
	/** The popup's open changes, with the reason and the event of each. */
	readonly events: Emitter<PopupEvents<T>>;
	/** The Positioner's element: the positioned element that holds the popup. */
	readonly positionerElement: T["element"] | null;
	/** The element the popup is anchored to and returns focus to: its owning trigger. */
	readonly anchorElement: T["element"] | null;
	/** The popup's registered trigger elements. */
	readonly triggers: {
		hasElement(element: T["element"]): boolean;
		hasMatchingElement(predicate: (element: T["element"]) => boolean): boolean;
		elements(): IterableIterator<T["element"]>;
		entries(): IterableIterator<[string, T["element"]]>;
	};
	/** Opens or closes the popup. Returns whether the change went through. */
	setOpen(
		open: boolean,
		details: ChangeEventDetails<string, {}, T>,
		source?: OpenChangeSource,
	): boolean;
}
