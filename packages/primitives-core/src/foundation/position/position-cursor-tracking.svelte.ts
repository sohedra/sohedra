// A popup that follows the pointer: what its triggers and the page tell it about the pointer, and
// whether the pointer's position becomes the popup's reference. The platform listens and builds
// the reference for a position (opaque here); this decides whether it is taken.

import { untrack } from "svelte";

import { isMouseLikePointerType } from "../hover/index.js";
import { type PlatformTypes, type PointerType, watch } from "../kernel/index.js";
import type { PopupView } from "../popup/index.js";

/** The axis a popup follows the pointer on. */
export type CursorTrackingAxis = "x" | "y" | "both";

/** What cursor tracking reads of the popup it positions. */
export type CursorTrackingView<T extends PlatformTypes = PlatformTypes> = Pick<
	PopupView<T>,
	"open" | "positionerElement"
>;

/** A popup's cursor tracking props, read inside its deriveds. */
export interface CursorTrackingProps {
	/** Whether the popup follows the pointer. */
	readonly enabled: boolean;
	/** The axis it follows the pointer on. */
	readonly axis: CursorTrackingAxis;
}

/** What a popup's cursor tracking is given once. */
export interface CursorTrackingDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup it positions. */
	readonly popup: CursorTrackingView<T>;
	/** Positions the popup against `reference`; `null` gives it its anchor back. */
	readonly setReference: (reference: object | null) => void;
}

/**
 * A popup that follows the pointer: its Root and its triggers, which may be outside the Root,
 * tell it where the pointer is, and it decides whether that position becomes the popup's
 * reference. The store that owns it connects it.
 */
export class CursorTracking<T extends PlatformTypes = PlatformTypes> {
	readonly #props: () => CursorTrackingProps;
	readonly #popup: CursorTrackingView<T>;
	readonly #setReference: (reference: object | null) => void;

	// The pointer's type decides what the popup follows, so it is reactive; the counter makes the
	// platform follow the pointer over the page again.
	#pointerType: PointerType | undefined = $state();
	#rejoins = $state(0);
	// Read when input arrives and never rendered: tracking that turned off while open stays off
	// until the next opening, and whether the platform is following the pointer over the page.
	#blocked = false;
	#onPage = false;

	// Compared by value: the platform's page listener is set up again only when one changes.
	// `$derived.by` because `#props` and `#popup` are set in the constructor.
	/** Whether the popup follows the pointer now. */
	readonly enabled: boolean = $derived.by(() => this.#props().enabled);
	/**
	 * Whether the pointer is followed over the page now. On touch, a closing popup doesn't follow
	 * the dismissing tap: only mouse-like pointers keep following while it is still there.
	 */
	readonly followsPage: boolean = $derived.by(() =>
		isMouseLikePointerType(this.#pointerType)
			? this.#popup.positionerElement != null
			: this.#popup.open,
	);

	/** `props` is read inside the deriveds, so each prop stays reactive. */
	constructor(props: () => CursorTrackingProps, deps: CursorTrackingDeps<T>) {
		this.#props = props;
		this.#popup = deps.popup;
		this.#setReference = deps.setReference;
	}

	/** The tracked axis, as it is when a reference is built. */
	get axis(): CursorTrackingAxis {
		return untrack(() => this.#props().axis);
	}

	/** The type of the pointer last seen on a trigger, as it is when a reference is built. */
	get pointerType(): PointerType | undefined {
		return untrack(() => this.#pointerType);
	}

	/** Changes when the platform should follow the pointer over the page again. */
	get rejoins(): number {
		return this.#rejoins;
	}

	/** A pointer went down on a trigger or entered it. */
	pointerSeen = (type: PointerType | undefined): void => {
		if (this.enabled) {
			this.#pointerType = type;
		}
	};

	/**
	 * The pointer moved over a trigger or entered it. While closed its position becomes the
	 * reference; while open only when the page isn't followed any more (the pointer came back from
	 * the popup), and the page is then followed again. `openedWithoutPointer` says the popup was
	 * opened by something that has no pointer position (focus); it counts only while open.
	 */
	overTrigger = (reference: () => object, openedWithoutPointer: boolean): void => {
		if (!this.enabled) {
			return;
		}
		if (!this.#popup.open) {
			this.#take(reference, openedWithoutPointer);
		} else if (!this.#onPage) {
			this.#take(reference, openedWithoutPointer);
			this.#rejoins += 1;
		}
	};

	/** The pointer moved over the page, outside the popup. */
	overPage = (reference: () => object, openedWithoutPointer: boolean): void => {
		this.#take(reference, openedWithoutPointer);
	};

	/** The platform started or stopped following the pointer over the page. */
	setFollowingPage = (following: boolean): void => {
		this.#onPage = following;
	};

	/** Gives the popup its anchor back. */
	release = (): void => {
		this.#setReference(null);
	};

	#take(reference: () => object, openedWithoutPointer: boolean): void {
		// A popup opened by something other than the pointer stays at its trigger while it is open:
		// once closed, how it was opened last says nothing about the next opening.
		if (this.#blocked || (this.#popup.open && openedWithoutPointer)) {
			return;
		}
		this.#setReference(reference());
	}

	/** Lifetime work. Called once by the store that owns it. */
	connect(): void {
		// Keeps the block in step: tracking that turns off while open stays off until the next
		// opening, and turning it on while open waits for the next opening too.
		watch(
			[() => this.enabled, () => this.#popup.positionerElement, () => this.#popup.open],
			([enabled, positioner, open]) => {
				if (enabled && !positioner) {
					this.#blocked = false;
				}
				if (!enabled && open) {
					this.#blocked = true;
				}
			},
		);
	}
}
