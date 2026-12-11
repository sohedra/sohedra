import type {
	PlatformTypes,
	PlatformEvent,
	REASONS,
	InteractionEventType,
	OpenChangeDetails,
	Scheduler,
	TreeService,
	FocusService,
	AnyPlatformEvent,
	Emitter,
	ChangeEventDetails,
	PointerType,
} from "../kernel/index.js";
import type { TransitionStatus } from "../presence/index.js";
import type { PopupTree } from "./popup-base-tree.js";

/** Events shared by a tree of nested popups (`popup.closed`, from a hover close). */
export type PopupTreeEvents<T extends PlatformTypes = PlatformTypes> = {
	"popup.closed": PlatformEvent<T, typeof REASONS.triggerHover>;
};

/** Whether Escape and outside presses inside a popup also dismiss its ancestors, both filled in. */
export interface BubbleAnswers {
	readonly escapeKey: boolean;
	readonly outsidePress: boolean;
}

/** What the tree knows about a popup: enough to decide dismissal and focus across nesting. */
export interface PopupNodeView<T extends PlatformTypes = PlatformTypes> {
	readonly open: boolean;
	readonly positionerElement: T["element"] | null;
	readonly popupElement: T["element"] | null;
	readonly anchorElement: T["element"] | null;
	readonly dismissBubbles: BubbleAnswers;
}

export interface PopupNode<T extends PlatformTypes = PlatformTypes> {
	readonly id: string;
	readonly parentId: string | null;
	context: PopupNodeView<T> | null;
}

/** What the platform knows about an open change, passed with it. */
export interface OpenChangeFacts {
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
	readonly pointerType?: PointerType | undefined;
}

/** A popup's own events: open changes, which its focus and hover interactions follow. */
export type PopupEvents<T extends PlatformTypes = PlatformTypes> = {
	openchange: OpenChangeDetails<T>;
};

/**
 * What every popup unit reads of a popup, and the open change it asks for: the base each
 * unit's view of a popup adds to.
 */
export interface PopupBaseView<T extends PlatformTypes = PlatformTypes> {
	/** The tree of nested popups: an open child keeps its parent open and answers first. */
	readonly tree: PopupTree<T> | null;
	/** The popup's node in {@link tree}. */
	readonly nodeId: string | undefined;
	readonly platform: {
		readonly scheduler: Scheduler;
		readonly tree: TreeService<T>;
		readonly focus: Pick<FocusService<T>, "record">;
	};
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
		source?: OpenChangeFacts,
	): boolean;
}
