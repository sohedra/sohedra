import { type PlatformTypes, watch } from "../../foundation/kernel/index.js";
import { Presence } from "../../foundation/presence/index.js";
import type { NavigationMenuStore } from "./navigation-menu-store.svelte.js";
import type { NavigationMenuContentState } from "./navigation-menu-types.js";

/** The NavigationMenu.Content props the store reads. */
export interface NavigationMenuContentStoreProps {
	/** The value of the item the content is in. */
	readonly itemValue: unknown;
	/** Whether the content stays mounted while closed. */
	readonly keepMounted: boolean;
}

/** What a content is given once. */
export interface NavigationMenuContentStoreDeps<T extends PlatformTypes> {
	/** The navigation menu the content belongs to. */
	readonly root: NavigationMenuStore<unknown, T>;
}

/** Where a content renders: moved into the Viewport, in place (hidden), or not at all. */
export type NavigationMenuContentPlacement = "viewport" | "inline" | "none";

/**
 * One item's content: open while the popup is mounted on its item, its own presence (the previous
 * item's content stays mounted while it animates out, laid over the new one and inert unless focus
 * is inside it), and where it renders: in the Viewport, or, kept mounted before any Viewport
 * exists, hidden in place.
 */
export class NavigationMenuContentStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => NavigationMenuContentStoreProps;
	readonly #root: NavigationMenuStore<unknown, T>;

	// 2. Owned objects
	/** The content's own presence: it animates out while another item's content enters. */
	readonly presence: Presence;
	#focusInside = $state(false);
	// Once a kept-mounted content reached a Viewport, it stays there. Committed by `connect()`;
	// `placement` reads the current answer too.
	#reachedViewport = $state(false);

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the popup is mounted on this content's item. */
	readonly open: boolean = $derived.by(
		() => this.#root.popup.mounted && this.#root.value === this.#props().itemValue,
	);
	/** Whether the content renders: its presence, while the popup is mounted. */
	readonly mounted: boolean = $derived.by(() => this.presence.mounted && this.#root.popup.mounted);
	/** The previous item's content animating out under the new one. */
	readonly exiting: boolean = $derived.by(() => !this.open && this.mounted);
	/** Whether the exiting content takes no input (unless focus is still inside it). */
	readonly inert: boolean = $derived.by(() => this.exiting && !this.#focusInside);
	/** Whether a kept-mounted content is hidden. */
	readonly hidden: boolean = $derived.by(() => this.#props().keepMounted && !this.mounted);
	/** Where the content renders. */
	readonly placement: NavigationMenuContentPlacement = $derived.by(() => {
		const keepMounted = this.#props().keepMounted;
		const hasContainer = this.#root.contentContainer != null;
		const reached = this.#reachedViewport || (keepMounted && hasContainer);
		if (keepMounted && !hasContainer && !reached) {
			return "inline";
		}
		if (!hasContainer || (!this.mounted && !keepMounted)) {
			return "none";
		}
		return "viewport";
	});
	/** NavigationMenu.Content's state. */
	readonly state: NavigationMenuContentState = $derived.by(() => ({
		open: this.open,
		transitionStatus: this.presence.transitionStatus,
		activationDirection: this.#root.activationDirection,
	}));

	/** Pure: reads no context. */
	constructor(
		props: () => NavigationMenuContentStoreProps,
		deps: NavigationMenuContentStoreDeps<T>,
	) {
		this.#props = props;
		this.#root = deps.root;
		this.presence = new Presence(() => ({ open: this.open }), {
			scheduler: deps.root.popup.platform.scheduler,
		});
	}

	// 4. Intents
	/** Focus entered the content (not a focus guard) or left it. */
	setFocusInside = (inside: boolean): void => {
		this.#focusInside = inside;
	};

	// 5. Lifetime
	/** Lifetime work: presence frames and commits. Call once during the content's init. */
	connect(): void {
		this.presence.connect();
		// A popup that unmounted before this content's exit animation finished ends it, so the next
		// opening enters with `starting` again.
		watch(
			() => this.#root.popup.mounted,
			(mounted) => {
				if (!mounted) {
					this.presence.complete();
				}
			},
		);
		// A kept-mounted content that reached a Viewport stays in one.
		watch.pre(
			() => this.#props().keepMounted && this.#root.contentContainer != null,
			(reached) => {
				if (reached) {
					this.#reachedViewport = true;
				}
			},
			{ lazy: false },
		);
	}
}
