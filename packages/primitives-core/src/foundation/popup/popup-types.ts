// The types every popup shares: what its store is built from, what an open change carries in and
// out, what a kind adds to the pipeline, what a trigger forwards, part states and its events.

import type {
	AnyPlatformEvent,
	Bound,
	ChangeEventDetails,
	InteractionEventType,
	Platform,
	PlatformEvent,
	PlatformTypes,
	PointerType,
	REASONS,
} from "../kernel/index.js";
import type { PopupAnswers, PopupStoreKind } from "./popup-behavior.js";
import type { HANDLE_ATTACH } from "./popup-handle.svelte.js";
import type { PopupTree } from "./popup-tree.js";

/** Change details every popup's `onOpenChange` receives (`preventUnmountOnClose` included). */
export type PopupChangeEventDetails<
	T extends PlatformTypes,
	Reason extends string = string,
> = ChangeEventDetails<Reason, { preventUnmountOnClose: () => void }, T>;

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
}

/** The popup Root props every popup store reads. The `open` binding is one of the deps. */
export interface PopupStoreProps<Details> {
	/** The `defaultOpen` prop: whether the popup is first open. */
	readonly defaultOpen: boolean | undefined;
	/** The controlled id of the trigger the popup belongs to. */
	readonly triggerId: string | null | undefined;
	/** The `defaultTriggerId` prop: the trigger the popup first belongs to. */
	readonly defaultTriggerId: string | null | undefined;
	/** Called when the popup is about to open or close; it may cancel the change. */
	readonly onOpenChange: ((open: boolean, details: Details) => void) | undefined;
	/** Called once the popup's enter or exit animations finished. */
	readonly onOpenChangeComplete: ((open: boolean) => void) | undefined;
	/** The handle that holds the store while it is connected, if any. */
	readonly handle?:
		| { [HANDLE_ATTACH](store: never, imperativeEvent: () => unknown): () => void }
		| undefined;
}

/** What a popup store is given once, from around its Root. */
export interface PopupStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The `open` binding. */
	readonly open: Bound<boolean | undefined>;
	/** The popup element's generated id. */
	readonly defaultPopupId: string;
	/** The tree of nested popups, shared with ancestors. */
	readonly tree: PopupTree<T> | null;
	/** Whether the popup is nested in another popup. */
	readonly nested: boolean;
	/** The platform the popup runs on; its helpers and child stores use it too. */
	readonly platform: Platform<T>;
	/** An inert store for a handle without a Root: it never opens. */
	readonly detached?: boolean | undefined;
	/** The platform's event for a change a handle asks for: a handle call runs no platform code. */
	readonly imperativeEvent?: (() => unknown) | undefined;
	/** The platform's event for a change no native event caused (a trigger unmounting). */
	readonly changeEvent?: (() => PlatformEvent<T, typeof REASONS.none>) | undefined;
}

/**
 * The details an open change is asked with: the kind's own, or those a shared interaction makes
 * with one of core's reasons (a dismissal, a handle, a list's navigation).
 */
export type PopupRequestDetails<Details, T extends PlatformTypes> =
	| Omit<Details, "preventUnmountOnClose">
	| ChangeEventDetails<(typeof REASONS)[keyof typeof REASONS], {}, T>;

/** One request to open or close a popup. */
export interface PopupRequest<Details, Source extends OpenChangeSource = OpenChangeSource> {
	readonly next: boolean;
	/** The change details `onOpenChange` receives. A `close` rule may fill in its `trigger`. */
	readonly details: Details;
	/** What the platform knows about the change. */
	readonly source: Source;
}

/**
 * What a kind of popup adds to the shared open pipeline. A store passes hooks in place of
 * writing its own `setOpen`; every rule is optional. `popup` is the popup store they belong to.
 */
export interface PopupHooks<
	Details,
	Source extends OpenChangeSource = OpenChangeSource,
	Popup = unknown,
> {
	/**
	 * Before an opening, which it may adjust (its details). Returns `false` to refuse it: the kind
	 * does what it does instead.
	 */
	open?(request: PopupRequest<Details, Source>): boolean | void;
	/**
	 * Before a close, which it may adjust (its details). Returns `false` to refuse it: the kind
	 * does what it does instead.
	 */
	close?(request: PopupRequest<Details, Source>): boolean | void;
	/** After an accepted opening. */
	opened?(request: PopupRequest<Details, Source>, popup: Popup): void;
	/** After an accepted close. */
	closed?(request: PopupRequest<Details, Source>, popup: Popup): void;
	/**
	 * `open` turned true or false, by a request or from outside (a bound `open`). Runs in an
	 * effect, after the update.
	 */
	openChanged?(open: boolean): void;
	/** The popup unmounted: the opening is over, so the kind forgets what it kept of it. */
	unmounted?(popup: Popup): void;
	/**
	 * Closes the popup because its active trigger unmounted, and returns whether it closed. Asked
	 * only when the kind's behaviour row says `lostTrigger: "close"`; absent, the popup closes with
	 * no event (`none`).
	 */
	lostTrigger?(): boolean;
}

/** What a kind of popup gives the popup store it owns, beside its Root's deps. */
export interface PopupKindDeps<Details, Source extends OpenChangeSource, Data, Popup> {
	/** The kind's name and behaviour row. */
	readonly kind: PopupStoreKind;
	/** What the kind adds to the open pipeline. */
	readonly hooks?: PopupHooks<Details, Source, Popup> | undefined;
	/** The kind's live answers. */
	readonly answers?: PopupAnswers | undefined;
	/** The popup's node in the tree, for a kind that joins it from its Root (a dialog). */
	readonly nodeId?: string | undefined;
	/** Takes what the owning trigger forwards beside the payload, which the popup keeps. */
	readonly applyTriggerData?: ((data: Data) => void) | undefined;
	/** What a handle holds while the Root is connected: the kind's store. Absent, the popup. */
	readonly handleStore?: object | undefined;
}

/** What a trigger forwards to the popup while it owns it. */
export interface PopupTriggerData<Payload> {
	readonly payload: Payload | undefined;
}

/** The kind of input that opened or closed a popup: a pointer type, or the keyboard. */
export type InteractionType = PointerType | "keyboard";

/** Why a popup skips its CSS transitions (`data-instant`). */
export type InstantType = "dismiss" | "click" | "focus" | "group" | "trigger-change" | undefined;

/** A popup Portal part's state: it has no fields. */
export interface PopupPortalState {}

/** A popup trigger part's state. */
export interface PopupTriggerState {
	/** Whether the trigger is currently disabled. */
	disabled: boolean;
	/** Whether the popup is currently open and was opened by this trigger. */
	open: boolean;
}

/** What an open change tells the popup's interactions. */
export interface OpenChangeDetails<T extends PlatformTypes = PlatformTypes> {
	open: boolean;
	reason: string;
	event: AnyPlatformEvent<T>;
	/** Whether the popup is nested in another popup. */
	nested: boolean;
	trigger: T["element"] | undefined;
}

/** A popup's own events: open changes, which its dismiss, focus and hover interactions follow. */
export type PopupEvents<T extends PlatformTypes = PlatformTypes> = {
	openchange: OpenChangeDetails<T>;
};
