import { untrack } from "svelte";

import {
	type Bound,
	Controllable,
	type PlatformTypes,
	type Scheduler,
} from "../../foundation/kernel/index.js";
import { Presence, type TransitionStatus } from "../../foundation/presence/index.js";
import type {
	CollapsibleRootChangeEventDetails,
	CollapsibleRootState,
} from "./collapsible-types.js";

/** The Collapsible.Root props the store reads. */
export interface CollapsibleStoreProps<T extends PlatformTypes> {
	/** Whether the panel is initially open. */
	readonly defaultOpen: boolean | undefined;
	/** Called with a proposed open state, before it is written. */
	readonly onOpenChange:
		| ((open: boolean, details: CollapsibleRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the collapsible ignores user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a collapsible is given once, when it is built. */
export interface CollapsibleStoreDeps {
	/** The `open` binding. */
	readonly open: Bound<boolean | undefined>;
	/** The panel's generated id, used until a panel registers another. */
	readonly defaultPanelId: string;
	/** The platform's frames, which time the presence. */
	readonly scheduler: Scheduler;
}

/**
 * A collapsible's open state, presence and panel id, shared by its parts (Collapsible's, and each
 * Accordion item's).
 */
export class CollapsibleStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => CollapsibleStoreProps<T>;

	// 2. Owned objects
	/** The open state: the `open` binding when controlled, else the store's own. */
	readonly #open: Controllable<boolean>;
	/** Mounted while open and while the panel animates out; `'idle'` once settled open. */
	readonly presence: Presence;

	// 3. Public state
	/**
	 * The panel's id as registered: `undefined` falls back to the generated id, `null` means the
	 * panel unmounted.
	 */
	#registeredPanelId: string | null | undefined = $state(undefined);

	/** The panel's generated id, used until a panel registers another. */
	readonly defaultPanelId: string;
	/** Whether the collapsible ignores user interaction. */
	readonly disabled: boolean = $derived.by(() => this.#props().disabled ?? false);
	/** The id `aria-controls` names; `undefined` while no panel is mounted. */
	readonly panelId: string | undefined = $derived.by(() =>
		this.#registeredPanelId === null ? undefined : (this.#registeredPanelId ?? this.defaultPanelId),
	);
	/** Collapsible.Root's and Collapsible.Trigger's state. */
	readonly state: CollapsibleRootState = $derived.by(() => ({
		open: this.open,
		disabled: this.disabled,
		transitionStatus: this.presence.transitionStatus,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => CollapsibleStoreProps<T>, deps: CollapsibleStoreDeps) {
		this.#props = props;
		this.defaultPanelId = deps.defaultPanelId;
		this.#open = new Controllable<boolean>({
			source: deps.open,
			default: () => props().defaultOpen ?? false,
			name: "Collapsible",
			state: "open",
		});
		this.presence = new Presence(() => ({ open: this.open }), {
			scheduler: deps.scheduler,
			enableIdleState: true,
			deferEndingState: true,
		});
	}

	/** Whether the panel is open. */
	get open(): boolean {
		return this.#open.current;
	}

	/** Whether the panel is mounted for its transitions (it may stay in the document while not). */
	get mounted(): boolean {
		return this.presence.mounted;
	}

	/** Where the panel's open or close transition is. */
	get transitionStatus(): TransitionStatus {
		return this.presence.transitionStatus;
	}

	// 4. Intents
	/**
	 * Proposes an open state. Calls `onOpenChange` first; returns `false` when it canceled or a
	 * function binding declined.
	 */
	setOpen = (next: boolean, details: CollapsibleRootChangeEventDetails<T>): boolean =>
		this.#open.set(next, details, this.#props().onOpenChange);

	/** A trigger press: proposes the opposite of the current state. */
	toggle = (details: CollapsibleRootChangeEventDetails<T>): boolean =>
		this.setOpen(!untrack(() => this.open), details);

	/**
	 * A panel mounted with `id` (`undefined`: the generated one). Returns its release, which marks
	 * the panel unmounted unless another registered since.
	 */
	registerPanel = (id: string | undefined): (() => void) => {
		this.#registeredPanelId =
			id ?? (untrack(() => this.#registeredPanelId) === null ? undefined : this.#registeredPanelId);
		return () => {
			if (untrack(() => this.#registeredPanelId) === id) {
				this.#registeredPanelId = null;
			}
		};
	};

	// 5. Lifetime
	/**
	 * The open state's development warnings and the presence frames. Called once by
	 * Collapsible.Root, or by the accordion item that owns the collapsible.
	 */
	connect(): void {
		this.#open.connect();
		this.presence.connect();
	}
}
