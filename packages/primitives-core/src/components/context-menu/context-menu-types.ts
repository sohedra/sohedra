// The states and the platform's facts of ContextMenu's own parts; the rest are Menu's.
import type {
	PlatformTypes,
	REASONS,
	PlatformEvent,
	Point,
	Scheduler,
	TreeService,
} from "../../foundation/kernel/index.js";
import type { OpenChangeFacts } from "../../foundation/popup-base/index.js";
import type { MenuRootState, MenuTriggerState, MenuRootChangeEventDetails } from "../menu/index.js";

/** The state of ContextMenu.Root. */
export interface ContextMenuRootState extends MenuRootState {}

/** The state of ContextMenu.Trigger. */
export interface ContextMenuTriggerState extends Omit<MenuTriggerState, "disabled"> {}

/** Where a context menu opened, in the platform's client coordinates. */
export interface ContextMenuAnchorRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** What the platform knows about a mouse release on an item of a context menu. */
export interface ContextMenuItemReleaseFacts {
	readonly x: number;
	readonly y: number;
	/** The released button (2: the secondary one). */
	readonly button: number;
	/** Whether the platform is macOS, where the right-button release can pick an item. */
	readonly mac: boolean;
}

/** What the platform knows about the release that ends the right click that opened the menu. */
export interface ContextMenuReleaseFacts<T extends PlatformTypes = PlatformTypes> {
	/** The element the release landed on, or `null`. */
	readonly target: T["element"] | null;
	/** The menu tree (`data-rootownerid`) of the popup the release is in, if any. */
	readonly rootOwnerId: string | null;
}

/** The details of an opening by the trigger, before the menu adds its own. */
export type OpenDetails<T extends PlatformTypes> = Omit<
	MenuRootChangeEventDetails<T>,
	"preventUnmountOnClose"
>;

/** The menu a ContextMenu.Trigger opens, as the trigger reads it. Its names are the menu store's. */
export interface ContextMenuTriggerMenuView<T extends PlatformTypes> {
	readonly popup: {
		readonly open: boolean;
		readonly positionerElement: T["element"] | null;
		setOpen(open: boolean, details: OpenDetails<T>, source?: OpenChangeFacts): boolean;
	};
	/** Whether the menu ignores user interaction. */
	readonly disabled: boolean;
	/** The root menu's id, which every popup of the tree is marked with. */
	readonly rootId: string;
	/** The press-and-release gesture of the menu tree. */
	readonly pressGesture: { allow(): void; reset(): void };
	/** A canceled opening closes every open menu of the tree. */
	closeTree(
		reason: typeof REASONS.cancelOpen,
		event: PlatformEvent<T, typeof REASONS.cancelOpen>,
	): void;
}

/** The context menu around a ContextMenu.Trigger, as the trigger reads it. */
export interface ContextMenuTriggerContextMenuView {
	/** The menu opens at `point`, by a touch's long press or a right click. */
	openAt(point: Point, touch: boolean): void;
}

/** What a ContextMenu.Trigger is given once, when it is built. */
export interface ContextMenuTriggerStoreDeps<T extends PlatformTypes> {
	/** The menu it opens. */
	readonly menu: ContextMenuTriggerMenuView<T>;
	/** The context menu it belongs to. */
	readonly contextMenu: ContextMenuTriggerContextMenuView;
	/** The platform's timers. */
	readonly scheduler: Scheduler;
	/** The platform's tree, to tell where the release landed. */
	readonly tree: TreeService<T>;
}
