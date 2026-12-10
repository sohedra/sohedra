import { type SwipeDirection, SwipeInteraction } from "../../foundation/gesture/index.js";
import {
	callUser,
	type ChangeEventDetails,
	createChangeEventDetails,
	type PlatformTypes,
	type Bound,
	Controllable,
	watch,
} from "../../foundation/kernel/index.js";
import type { DialogStore } from "../dialog/index.js";
import type { DrawerProviderStore } from "./drawer-provider-store.svelte.js";
import {
	getSnapPointRange,
	resolveActiveSnapPoint,
	type ResolvedDrawerSnapPoint,
	resolveSnapPoints,
	type SnapPointMeasurements,
	type SnapPointRange,
	snapPointOffsetProgress,
} from "./drawer-rules.js";
import { DrawerStackStore } from "./drawer-stack-store.svelte.js";
import type {
	DrawerContentState,
	DrawerPopupState,
	DrawerRootChangeEventDetails,
	DrawerRootChangeEventReason,
	DrawerRootSnapPointChangeEventDetails,
	DrawerSnapPoint,
} from "./drawer-types.js";

/** The Drawer.Root props the store reads. The `snapPoint` binding is one of the deps. */
export interface DrawerStoreProps<T extends PlatformTypes> {
	/** The `swipeDirection` prop: the direction a swipe dismisses the drawer in. */
	readonly swipeDirection: SwipeDirection | undefined;
	/** The `snapPoints` prop: the positions the drawer can rest at. */
	readonly snapPoints: readonly DrawerSnapPoint[] | undefined;
	/** The `snapToSequentialPoints` prop: a release moves to the next snap point only. */
	readonly snapToSequentialPoints: boolean | undefined;
	/** The `defaultSnapPoint` prop: the snap point a closed drawer opens at. */
	readonly defaultSnapPoint: DrawerSnapPoint | null | undefined;
	/** Called before the active snap point changes; it may cancel the change. */
	readonly onSnapPointChange:
		| ((
				snapPoint: DrawerSnapPoint | null,
				details: DrawerRootSnapPointChangeEventDetails<T>,
		  ) => void)
		| undefined;
	/** The Root's `onOpenChange`, which the drawer's dialog calls through {@link DrawerStore.handleOpenChange}. */
	readonly onOpenChange:
		| ((open: boolean, details: DrawerRootChangeEventDetails<T>) => void)
		| undefined;
}

/** What a drawer is given once, from around its Root. */
export interface DrawerStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The `snapPoint` binding. */
	readonly snapPoint: Bound<DrawerSnapPoint | null | undefined>;
	/** The dialog the drawer is: a `DialogStore` of the `drawer` variant. */
	readonly dialog: DialogStore<unknown, T>;
	/** The drawer this one is nested in, whose stack it reports to. */
	readonly parent: DrawerStore<T> | null;
	/** The Drawer.Provider around the drawer, which it tells whether it is open. */
	readonly provider: DrawerProviderStore | null;
}

/**
 * A drawer's state on top of its dialog's: the swipe direction, snap points and the active one,
 * the swipe's settled state, and its place in a nested stack and in a Drawer.Provider.
 */
export class DrawerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => DrawerStoreProps<T>;
	readonly #provider: DrawerProviderStore | null;
	// Whether the owner passed `snapPoint` when the Root was created: fixed at mount.
	readonly #snapPointControlled: boolean;

	// 2. Owned objects
	readonly #snapPoint: Controllable<DrawerSnapPoint | null>;
	/** The dialog the drawer is. */
	readonly dialog: DialogStore<unknown, T>;
	/** The drawer's place in a stack of nested drawers. */
	readonly stack: DrawerStackStore;
	/** The Viewport's swipe to dismiss: whether it runs and its direction. */
	readonly swipe = new SwipeInteraction();

	#viewportHeight = $state(0);
	#rootFontSize = $state(16);
	#viewportElement: T["element"] | null = $state.raw(null);
	#swipeStrength: number | null = $state(null);
	// Whether Drawer.SwipeArea is drawing the popup while it opens: bookkeeping read on open.
	#swipeAreaActive = false;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor.
	/** Whether the drawer is open: its dialog's open state. */
	get open(): boolean {
		return this.dialog.popup.open;
	}

	/** The drawer's Popup element: its dialog's. */
	get popupElement(): T["element"] | null {
		return this.dialog.popup.popupElement;
	}

	readonly swipeDirection: SwipeDirection = $derived.by(
		() => this.#props().swipeDirection ?? "down",
	);
	readonly snapPoints: readonly DrawerSnapPoint[] | undefined = $derived.by(
		() => this.#props().snapPoints,
	);
	readonly hasSnapPoints: boolean = $derived.by(() => (this.snapPoints?.length ?? 0) > 0);
	readonly snapToSequentialPoints: boolean = $derived.by(
		() => this.#props().snapToSequentialPoints ?? false,
	);
	/** Whether the swipe runs along the vertical axis. */
	readonly vertical: boolean = $derived(
		this.swipeDirection === "down" || this.swipeDirection === "up",
	);
	/** The directions the Viewport swipes in: with snap points, both ways along the axis. */
	readonly swipeDirections: readonly SwipeDirection[] = $derived.by(() => {
		if (this.hasSnapPoints && this.vertical) {
			return this.swipeDirection === "down" ? ["down", "up"] : ["up", "down"];
		}
		return [this.swipeDirection];
	});
	/** The snap point a closed drawer opens at. */
	readonly defaultSnapPoint: DrawerSnapPoint | null = $derived.by(() => {
		const props = this.#props();
		return props.defaultSnapPoint !== undefined
			? props.defaultSnapPoint
			: (props.snapPoints?.[0] ?? null);
	});
	/**
	 * The active snap point: an uncontrolled one (no `snapPoint` when the Root was created) that
	 * isn't one of the snap points is the default.
	 */
	readonly activeSnapPoint: DrawerSnapPoint | null = $derived.by(() => {
		const active = this.#snapPoint.current;
		if (this.#snapPointControlled || !this.hasSnapPoints) {
			return active;
		}
		if (active === null || !this.snapPoints!.some((point) => Object.is(point, active))) {
			return this.defaultSnapPoint;
		}
		return active;
	});
	/** Whether the active snap point is the full-height expanded state (`data-expanded`). */
	readonly expanded: boolean = $derived(this.activeSnapPoint === 1);
	readonly #measurements: SnapPointMeasurements = $derived.by(() => ({
		viewportHeight: this.#viewportHeight,
		popupHeight: this.stack.popupHeight,
		rootFontSize: this.#rootFontSize,
	}));
	/** The snap points placed in the measured viewport. */
	readonly resolvedSnapPoints: readonly ResolvedDrawerSnapPoint[] = $derived(
		resolveSnapPoints(this.snapPoints, this.#measurements),
	);
	/** How far (px) the popup moves down to show the active snap point. */
	readonly activeSnapPointOffset: number | null = $derived.by(
		() =>
			resolveActiveSnapPoint(this.activeSnapPoint, this.resolvedSnapPoints, this.#measurements)
				?.offset ?? null,
	);
	/** The two lowest snap points' distance (two or more snap points, vertical). */
	readonly snapPointRange: SnapPointRange | null = $derived.by(() =>
		this.hasSnapPoints && (this.snapPoints?.length ?? 0) >= 2
			? getSnapPointRange(this.resolvedSnapPoints, this.vertical)
			: null,
	);
	/** The active snap point's progress between the two lowest ones. */
	readonly snapPointProgress: number | null = $derived.by(() =>
		this.snapPointRange && this.activeSnapPointOffset !== null
			? snapPointOffsetProgress(this.snapPointRange, this.activeSnapPointOffset)
			: null,
	);
	/** `--drawer-snap-point-offset`: the active snap point's offset along the swipe direction. */
	readonly snapPointOffset: number = $derived.by(() => {
		if (!this.hasSnapPoints || !this.vertical || this.activeSnapPointOffset === null) {
			return 0;
		}
		return this.swipeDirection === "up" ? -this.activeSnapPointOffset : this.activeSnapPointOffset;
	});
	/** `--drawer-height`: the measured height while a nested drawer is present or it closes. */
	readonly popupHeightVar: number | null = $derived.by(() => {
		const height = this.stack.popupHeight;
		const autoHeight =
			!this.stack.hasNestedDrawer && this.dialog.popup.transitionStatus !== "ending";
		return height && !autoHeight ? height : null;
	});

	/** The Popup part's state. */
	readonly popupState: DrawerPopupState = $derived.by(() => ({
		open: this.dialog.popup.open,
		nested: this.dialog.nestedInDialog,
		transitionStatus: this.dialog.popup.transitionStatus,
		expanded: this.expanded,
		nestedDrawerOpen: this.dialog.nestedOpenDrawerCount > 0,
		nestedDrawerSwiping: this.stack.nestedSwiping,
		swipeDirection: this.swipeDirection,
		swiping: this.swiping,
	}));
	/** The Content part's state: it has no fields. */
	readonly contentState: DrawerContentState = {};
	/**
	 * `--drawer-swipe-strength` on the Popup and the Backdrop: how fast a dismissing release
	 * finishes, `1` (the full duration) without a Viewport or a valid strength.
	 */
	readonly popupSwipeStrength: number = $derived.by(() => {
		const strength = this.#viewportElement === null ? null : this.#swipeStrength;
		return strength !== null && Number.isFinite(strength) && strength > 0 ? strength : 1;
	});

	/**
	 * Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive.
	 * The drawer is the dialog in `deps`; the parent drawer and the provider are what its Root found
	 * around it.
	 */
	constructor(props: () => DrawerStoreProps<T>, deps: DrawerStoreDeps<T>) {
		this.#props = props;
		this.dialog = deps.dialog;
		this.#provider = deps.provider;
		this.stack = new DrawerStackStore({
			parent: deps.parent?.stack ?? null,
			dialog: deps.dialog.popup,
		});
		this.#snapPointControlled = deps.snapPoint.value !== undefined;
		this.#snapPoint = new Controllable({
			source: deps.snapPoint,
			default: () => this.defaultSnapPoint,
			name: "Drawer",
			state: "snapPoint",
			writeInitial: false,
		});
	}

	/** The Viewport's element, which snap points and the virtual keyboard are measured in. */
	get viewportElement(): T["element"] | null {
		return this.#viewportElement;
	}

	/** `--drawer-swipe-strength` after a dismissing release (`null`: the full duration). */
	get swipeStrength(): number | null {
		return this.#swipeStrength;
	}

	/** Whether Drawer.SwipeArea is drawing the popup while it opens. */
	get swipeAreaActive(): boolean {
		return this.#swipeAreaActive;
	}

	/** Whether the drawer hears the system's close requests: the topmost open drawer. */
	get hearsCloseRequests(): boolean {
		return this.dialog.popup.open && this.dialog.isTopmost;
	}

	/** Whether the Viewport's swipe is running (`data-swiping`). */
	get swiping(): boolean {
		return this.#viewportElement !== null && this.swipe.swiping;
	}

	// 4. Intents
	/**
	 * Opens or closes the drawer through its dialog, with a drawer's change reasons (a swipe, the
	 * system back gesture).
	 */
	setOpen = (
		next: boolean,
		details: ChangeEventDetails<DrawerRootChangeEventReason, {}, T>,
	): void => {
		this.dialog.popup.setOpen(next, details);
	};

	/**
	 * A close request from the system (Android's back gesture): closes the drawer. One the
	 * platform can't cancel closes even when `onOpenChange` cancels. Returns whether it was
	 * canceled, so the platform keeps listening for the next request.
	 */
	requestClose = (
		details: ChangeEventDetails<DrawerRootChangeEventReason, {}, T>,
		cancelable: boolean,
	): boolean => {
		if (!this.dialog.popup.open) {
			return false;
		}
		if (!cancelable) {
			details.cancel = () => {};
		}
		this.setOpen(false, details);
		return details.isCanceled;
	};

	/** Changes the active snap point; `onSnapPointChange` may cancel it. */
	setActiveSnapPoint = (
		next: DrawerSnapPoint | null,
		details: DrawerRootSnapPointChangeEventDetails<T>,
	): void => {
		this.#snapPoint.set(next, details, this.#props().onSnapPointChange);
	};

	/**
	 * The dialog's `onOpenChange`: the user's first; a close that goes through returns the snap
	 * point to the default for the next opening.
	 */
	handleOpenChange = (next: boolean, details: DrawerRootChangeEventDetails<T>): void => {
		callUser(this.#props().onOpenChange, next, details);
		if (details.isCanceled || next || !this.hasSnapPoints) {
			return;
		}
		this.setActiveSnapPoint(
			this.defaultSnapPoint,
			createChangeEventDetails(details.reason, details.event, details.trigger),
		);
	};

	/** Records the Viewport's element (or `null` when it goes away). */
	setViewportElement = (element: T["element"] | null): void => {
		this.#viewportElement = element;
	};

	/** The platform measured the viewport's height and the root font size (for `rem` points). */
	measureViewport = (height: number, rootFontSize: number): void => {
		this.#viewportHeight = height;
		if (Number.isFinite(rootFontSize)) {
			this.#rootFontSize = rootFontSize;
		}
	};

	/** Sets how fast the release that dismisses finishes (`null`: the full duration). */
	setSwipeStrength = (strength: number | null): void => {
		this.#swipeStrength = strength;
	};

	/** Drawer.SwipeArea starts or stops drawing the popup. */
	setSwipeAreaActive = (active: boolean): void => {
		this.#swipeAreaActive = active;
	};

	// 5. Lifetime
	/**
	 * Development warnings, reporting to the drawer this one is nested in, and to the
	 * Drawer.Provider whether it is open. Call once during the Root's init.
	 */
	connect(): void {
		this.#snapPoint.connect();
		this.stack.connect();
		const provider = this.#provider;
		if (!provider) {
			return;
		}
		// A drawer that goes away no longer counts as open in the provider.
		$effect.pre(() => () => provider.removeDrawer(this));
		// The provider knows whether the drawer is open.
		watch.pre(
			() => this.dialog.popup.open,
			(open) => provider.setDrawerOpen(this, open),
		);
	}
}
