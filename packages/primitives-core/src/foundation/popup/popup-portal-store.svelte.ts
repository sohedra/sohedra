import type { PlatformTypes } from "../kernel/index.js";
import type {
	PopupPortalState,
	PopupPortalStoreProps,
	PopupPortalStoreDeps,
} from "./popup-types.js";

/**
 * A popup Portal part's state: whether it renders, and whether it keeps the popup mounted while
 * closed, which the parts inside it (the Positioner) read through the component's context.
 */
export class PopupPortalStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PopupPortalStoreProps;
	readonly #popup: PopupPortalStoreDeps<T>["popup"];

	// 3. State. `$derived.by` because the inputs are assigned in the constructor, after these
	// initialisers.
	/** The Portal part's state: it has no fields. */
	readonly state: PopupPortalState = {};
	/** Whether the portal renders: the popup is mounted, or the portal keeps it mounted. */
	readonly mounted: boolean = $derived.by(() => this.#popup.mounted || this.#props().keepMounted);

	/** Pure: `props` is called inside the derived, so each prop stays reactive. */
	constructor(props: () => PopupPortalStoreProps, deps: PopupPortalStoreDeps<T>) {
		this.#props = props;
		this.#popup = deps.popup;
	}

	/** Whether the portal keeps the popup mounted while it is closed. */
	get keepMounted(): boolean {
		return this.#props().keepMounted;
	}
}
