// The popup side of a popup's hover: keeps a hover-opened popup open while the pointer is over it,
// and closes it when the pointer leaves.

import { type PlatformTypes, Timeout } from "../kernel/index.js";
import type { PopupView } from "../popup/index.js";
import { getDelay, hasOpenChild, isHoverOpenEvent, isPinned } from "./hover-rules.js";
import { changeOpen } from "./hover-trigger-interaction.js";
import type { HoverEvent } from "./hover-types.js";

/** The popup element's hover props. Read when a pointer event arrives. */
export interface HoverPopupInteractionProps {
	/** Whether hovering the popup keeps it open. */
	readonly enabled: boolean;
	/** How long to wait before closing once the pointer leaves, in ms. */
	readonly closeDelay: number;
}

/** What the popup's hover store is given once. */
export interface HoverPopupInteractionDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup it keeps open and closes. */
	readonly popup: PopupView<T>;
	/**
	 * Lets the platform apply a committed hover change at once (web: `flushSync`), so running
	 * animations see the new state.
	 */
	readonly flush: () => void;
}

/**
 * The popup side of a popup's hover: keeps a hover-opened popup open while hovered and closes it
 * when the pointer leaves, unless it moved into a trigger, a nested popup or the safe polygon,
 * or the popup was opened by a click.
 */
export class HoverPopupInteraction<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #popup: PopupView<T>;
	readonly #props: () => HoverPopupInteractionProps;
	readonly #flush: () => void;

	// 2. Owned objects
	readonly #childClosedTimeout: Timeout;

	// 3. State
	// While the popup waits for its last open child to close: the removal of that listener.
	#removeChildClosedListener: (() => void) | null = null;

	/** `props` is read when a pointer event arrives. */
	constructor(props: () => HoverPopupInteractionProps, deps: HoverPopupInteractionDeps<T>) {
		this.#popup = deps.popup;
		this.#props = props;
		this.#flush = deps.flush;
		this.#childClosedTimeout = new Timeout(deps.popup.platform.scheduler);
	}

	// 4. Intents
	// Closes once the last open child closed, unless the pointer came back meanwhile.
	readonly #onNodeClosed = (event: HoverEvent<T>) => {
		const popup = this.#popup;
		const tree = popup.tree;
		if (!tree || hasOpenChild(popup)) {
			return;
		}
		// Let the pointer's entering fire first, in case the child closed because it moved here.
		this.#childClosedTimeout.start(0, () => {
			this.#stopWaitingForChild();
			changeOpen(popup, this.#flush, false, event);
			tree.events.emit("popup.closed", event);
		});
	};

	/** A press inside the popup: on an interactive element, `opensPopup` if it opens another one. */
	pressInside = (interactive: boolean, opensPopup: boolean): void => {
		this.#popup.hover?.setInteractedInside(interactive && opensPopup);
	};

	/** The pointer entered the popup: the pointer block it travelled through lifts. */
	enter = (): void => {
		this.#popup.hover?.clearPointerBlock();
		this.#popup.hover?.openChangeTimeout.clear();
		this.#childClosedTimeout.clear();
		this.#stopWaitingForChild();
	};

	/**
	 * The pointer left the popup, into another enabled trigger, into a nested popup, or elsewhere.
	 */
	leave = (event: HoverEvent<T>, into: { enabledTrigger: boolean; descendant: boolean }): void => {
		const popup = this.#popup;
		const shared = popup.hover;
		const tree = popup.tree;
		// A popup hover never opens has no hover state to leave.
		if (shared === null) {
			return;
		}
		if (hasOpenChild(popup) && tree) {
			this.#removeChildClosedListener ??= tree.events.on("popup.closed", this.#onNodeClosed);
			return;
		}
		if (into.enabledTrigger || into.descendant) {
			return;
		}
		// An active safe polygon decides.
		const handler = shared.handler;
		if (handler) {
			handler(event);
			return;
		}
		shared.clearPointerBlock();
		// Only an open popup closes when the pointer leaves it: the recorded open event outlives a
		// close the app makes itself, and that popup has nothing left to close.
		if (popup.open && isHoverOpenEvent(popup.openEventType) && !isPinned(popup)) {
			const closeDelay = getDelay(this.#props().closeDelay, "close", shared.pointerType);
			const close = () => {
				changeOpen(popup, this.#flush, false, event);
				tree?.events.emit("popup.closed", event);
			};
			if (closeDelay) {
				shared.openChangeTimeout.start(closeDelay, close);
			} else {
				shared.openChangeTimeout.clear();
				close();
			}
		}
	};

	/** The popup's listeners went away: drops the pending child-closed check. */
	stop = (): void => {
		this.#stopWaitingForChild();
		this.#childClosedTimeout.clear();
	};

	#stopWaitingForChild(): void {
		this.#removeChildClosedListener?.();
		this.#removeChildClosedListener = null;
	}
}
