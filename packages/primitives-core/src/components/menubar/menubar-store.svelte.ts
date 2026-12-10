import { RovingFocus } from "../../foundation/composite/index.js";
import {
	type OrderService,
	type PlatformTypes,
	REASONS,
	type Scheduler,
	Timeout,
} from "../../foundation/kernel/index.js";
import { PopupTree } from "../../foundation/popup-base/index.js";
import { MenuPressGesture } from "../menu/index.js";
import type { MenubarView } from "../menu/index.js";
import type { MenubarOrientation, MenubarState } from "./menubar-types.js";

/** The Menubar props the store reads. */
export interface MenubarStoreProps {
	/** The menubar element's id: the root owner id of its menus. */
	readonly id: string;
	/** Whether an open menu locks the page scroll and blocks pointer input outside the menubar. */
	readonly modal: boolean | undefined;
	/** Whether the whole menubar ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The axis the triggers move on. */
	readonly orientation: MenubarOrientation | undefined;
	/** Whether the arrows wrap around the ends. */
	readonly loopFocus: boolean | undefined;
}

/** What a menubar is given once, from around it. */
export interface MenubarStoreDeps<T extends PlatformTypes> {
	/** Times the hand-over between menus. */
	readonly scheduler: Scheduler;
	/** Orders the triggers as the document does. */
	readonly order: OrderService<T>;
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: () => boolean;
}

/**
 * A menubar's state: its triggers are the items of a roving tab stop with Home and End, which
 * focuses on hover while one of its menus is open; whether one is open; and what its menus share
 * (modality, disabled state, orientation, the root owner id, their popup tree and the
 * press-and-release gesture).
 */
export class MenubarStore<T extends PlatformTypes = PlatformTypes> implements MenubarView<T> {
	// 1. Inputs
	readonly #props: () => MenubarStoreProps;

	// 2. Owned objects
	/** The roving tab stop between the triggers, which register with its collection. */
	readonly roving: RovingFocus<T>;
	/** The popup tree of the menus: an opening menu closes its siblings. */
	readonly tree: PopupTree<T> = new PopupTree<T>();
	/** Shared with its menus: a press that opened one may activate an item on release. */
	readonly pressGesture: MenuPressGesture;
	readonly #handover: Timeout;
	#hasSubmenuOpen = $state(false);
	#contentElement: T["element"] | null = $state.raw(null);
	// Bookkeeping nothing renders: the menus open now.
	readonly #openMenus = new Set<object>();

	// 3. State. `$derived.by` because `#props` is assigned in the constructor.
	/** The root owner id of the menubar's menus. */
	readonly rootId: string = $derived.by(() => this.#props().id);
	/** Whether an open menu locks the page scroll and blocks pointer input outside the menubar. */
	readonly modal: boolean = $derived.by(() => this.#props().modal ?? true);
	/** Whether every trigger and menu of the menubar ignores user interaction. */
	readonly disabled: boolean = $derived.by(() => this.#props().disabled ?? false);
	/** The axis the triggers move on. */
	readonly orientation: MenubarOrientation = $derived.by(
		() => this.#props().orientation ?? "horizontal",
	);
	/** The Menubar part's state. */
	readonly state: MenubarState = $derived.by(() => ({
		orientation: this.orientation,
		modal: this.modal,
		hasSubmenuOpen: this.#hasSubmenuOpen,
	}));

	/** Pure: reads no context. */
	constructor(props: () => MenubarStoreProps, deps: MenubarStoreDeps<T>) {
		this.#props = props;
		this.pressGesture = new MenuPressGesture({
			scheduler: deps.scheduler,
		});
		this.#handover = new Timeout(deps.scheduler);
		// Getters: the roving tab stop reads its props before these deriveds are assigned.
		const orientation = () => this.orientation;
		const hasSubmenuOpen = () => this.#hasSubmenuOpen;
		this.roving = new RovingFocus<T>(
			() => ({
				rtl: deps.rtl(),
				disabled: false,
				get orientation() {
					return orientation();
				},
				loopFocus: props().loopFocus ?? true,
				homeAndEnd: true,
				// While a menu is open, the pointer moving over a trigger focuses it, opening its menu.
				get highlightItemOnHover() {
					return hasSubmenuOpen();
				},
			}),
			{ order: deps.order, modifierKeys: [] },
		);
	}

	/** Whether a menu of the menubar is open. */
	get hasSubmenuOpen(): boolean {
		return this.#hasSubmenuOpen;
	}

	/** The menubar element, cut out of a modal menu's backdrop. */
	get contentElement(): T["element"] | null {
		return this.#contentElement;
	}

	// 4. Intents
	/** The menubar element, or `null` once it is gone. */
	setContentElement = (element: T["element"] | null): void => {
		this.#contentElement = element;
	};

	/**
	 * The menu `menu` opened or closed. Moving to another menu closes one as the next opens, so such
	 * a close keeps the menubar open until the task ends; so does any close while another menu is
	 * open, in case the previous menu's close lands after the next one's opening.
	 */
	menuOpenChanged = (menu: object, open: boolean, reason: string | null): void => {
		if (open) {
			this.#openMenus.add(menu);
			this.#hasSubmenuOpen = true;
			return;
		}
		this.#openMenus.delete(menu);
		if (this.#openMenus.size > 0) {
			return;
		}
		if (reason === REASONS.siblingOpen || reason === REASONS.listNavigation) {
			this.#handover.start(0, () => this.#closeIfNoneOpen());
			return;
		}
		this.#hasSubmenuOpen = false;
	};

	/** The menu `menu` unmounted: an open one no longer keeps the menubar open. */
	forget = (menu: object): void => {
		if (this.#openMenus.delete(menu)) {
			this.#closeIfNoneOpen();
		}
	};

	#closeIfNoneOpen(): void {
		if (this.#openMenus.size === 0) {
			this.#hasSubmenuOpen = false;
		}
	}

	// 5. Lifetime
	/** The roving tab stop, and the pending handover check. Called once by Menubar. */
	connect(): void {
		this.roving.connect();
		// The handover check never outlives the menubar.
		$effect(() => () => this.#handover.clear());
	}
}
