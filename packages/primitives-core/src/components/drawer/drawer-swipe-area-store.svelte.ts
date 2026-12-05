import { type SwipeDirection, SwipeInteraction } from "../../foundation/gesture/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { OPPOSITE_SWIPE_DIRECTION } from "./drawer-rules.js";
import type { DrawerStore } from "./drawer-store.svelte.js";
import type { DrawerSwipeAreaState } from "./drawer-types.js";

/** The Drawer.SwipeArea props the store reads. */
export interface DrawerSwipeAreaStoreProps {
	/** The `disabled` prop: the area takes no swipes. */
	readonly disabled: boolean;
	/** The `swipeDirection` prop: the direction a swipe opens the drawer in. */
	readonly swipeDirection: SwipeDirection | undefined;
}

/** What a swipe area is given once, when it is built. */
export interface DrawerSwipeAreaStoreDeps<T extends PlatformTypes> {
	/** The drawer the area opens. */
	readonly drawer: DrawerStore<T>;
}

/** A Drawer.SwipeArea: its directions, whether it takes swipes, and its state. */
export class DrawerSwipeAreaStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => DrawerSwipeAreaStoreProps;
	readonly #drawer: DrawerStore<T>;

	// 2. Owned objects
	/** The area's own swipe: whether it runs and its direction. */
	readonly swipe = new SwipeInteraction();

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	#active = $state(false);
	/** The direction a swipe opens the drawer in: the prop, else the one the drawer closes against. */
	readonly openDirection: SwipeDirection = $derived.by(
		() => this.#props().swipeDirection ?? OPPOSITE_SWIPE_DIRECTION[this.#drawer.swipeDirection],
	);
	/** The direction a swipe closes the drawer it opened. */
	readonly dismissDirection: SwipeDirection = $derived.by(
		() => OPPOSITE_SWIPE_DIRECTION[this.openDirection],
	);
	/** Whether the area takes swipes: not disabled, and the drawer closed or opened by this area. */
	readonly enabled: boolean = $derived.by(
		() => !this.#props().disabled && (!this.#drawer.dialog.popup.open || this.#active),
	);
	/** The SwipeArea part's state. */
	readonly state: DrawerSwipeAreaState = $derived.by(() => ({
		open: this.#drawer.dialog.popup.open,
		swiping: this.swipe.swiping,
		swipeDirection: this.openDirection,
		disabled: this.#props().disabled,
	}));

	/** Pure: reads no context. */
	constructor(props: () => DrawerSwipeAreaStoreProps, deps: DrawerSwipeAreaStoreDeps<T>) {
		this.#props = props;
		this.#drawer = deps.drawer;
	}

	/** Whether a swipe from this area is opening, or has opened, the drawer. */
	get active(): boolean {
		return this.#active;
	}

	// 4. Intents
	/** A swipe from this area started opening the drawer. */
	swipeStarted = (): void => {
		this.#active = true;
	};

	/** The area's swipe is over: the drawer opened or stayed closed. */
	swipeEnded = (): void => {
		this.#active = false;
	};
}
