// Which registered trigger a popup belongs to, and the element it is anchored to.

import { untrack } from "svelte";

import { CommittedValue, type PlatformTypes, type Scheduler } from "../kernel/index.js";
import type { PopupTriggerMap } from "./popup-trigger-map.js";
import type { TriggerChangeStep } from "./popup-types.js";

/** How a popup closes when its active trigger unmounts while open. */
export interface LostTriggerClose {
	/** The popup's clock: the close waits for the current work. */
	readonly scheduler: Scheduler;
	/** Closes the popup; returns whether the close went through. */
	readonly close: () => boolean;
}

/** What the active-trigger bookkeeping reads: its popup's open state and the Root's props. */
export interface ActiveTriggerStoreProps {
	/** Whether the popup is open. */
	readonly open: boolean;
	/** Whether the popup is mounted. */
	readonly mounted: boolean;
	/** The controlled `triggerId` prop. */
	readonly triggerId: string | null | undefined;
	/** The `defaultTriggerId` prop: the trigger the popup first belongs to. */
	readonly defaultTriggerId: string | null | undefined;
}

/** What the active-trigger bookkeeping is given once. */
export interface ActiveTriggerStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup's registered triggers. */
	readonly triggers: PopupTriggerMap<T>;
	/** Tells the popup each step of a move to another trigger, which sets its instant type. */
	readonly reportTriggerChange: (step: TriggerChangeStep) => void;
	/** How the popup closes when its active trigger unmounts while open; none keeps it open. */
	readonly lost?: LostTriggerClose | undefined;
}

/**
 * Which registered trigger a popup belongs to, including the one it claims implicitly: the active
 * trigger's id and element, the element the popup is anchored to, and whether it opened without a
 * trigger. `PopupStore` owns one and decides when it changes.
 */
export class ActiveTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ActiveTriggerStoreProps;
	readonly #triggers: PopupTriggerMap<T>;
	readonly #reportTriggerChange: (step: TriggerChangeStep) => void;
	readonly #lost: LostTriggerClose | undefined;

	// 2. Owned objects
	#id: string | null = $state(null);
	#element: T["element"] | null = $state.raw(null);
	#openedWithoutTrigger = $state(false);
	#triggerChanging = $state(false);
	// The last trigger element stays the popup's anchor after the popup unmounts (only element
	// values are synced); a kept-mounted Positioner clears it. Committed by `connect()` after each
	// update, never while deriving.
	readonly #lastAnchor = new CommittedValue<T["element"] | null>({ initial: null });

	// 3. State
	/** The active trigger's id: the controlled `triggerId`, else the store's own. */
	readonly id: string | null = $derived.by(() => this.#props().triggerId ?? this.#id);

	readonly #anchor: T["element"] | null = $derived(this.element ?? this.#lastAnchor.current);

	/** Pure: `props` is called inside the deriveds and queries, so each value stays reactive. */
	constructor(props: () => ActiveTriggerStoreProps, deps: ActiveTriggerStoreDeps<T>) {
		this.#props = props;
		this.#triggers = deps.triggers;
		this.#reportTriggerChange = deps.reportTriggerChange;
		this.#lost = deps.lost;
		this.#id = props().defaultTriggerId ?? null;
	}

	/** The active trigger element, while the popup is mounted. */
	get element(): T["element"] | null {
		return this.#props().mounted ? this.#element : null;
	}

	/** The active trigger, or the last one while unmounted. */
	get anchor(): T["element"] | null {
		return this.#anchor;
	}

	/** Whether the open popup belongs to no trigger yet but has exactly one to claim it. */
	get hasOnlyTrigger(): boolean {
		return (
			this.#props().open &&
			this.id == null &&
			!this.#openedWithoutTrigger &&
			this.#triggers.size === 1
		);
	}

	/**
	 * Whether the open popup moved to another trigger and its transitions run once more: the
	 * platform waits for them, then calls {@link finishTriggerChange}.
	 */
	get triggerChanging(): boolean {
		return this.#triggerChanging;
	}

	/** Whether the trigger with `triggerId` is the active one. */
	isActive(triggerId: string | undefined): boolean {
		return triggerId !== undefined && this.id === triggerId;
	}

	/** Whether the popup is open and owned by the trigger with `triggerId`. */
	isOpenedBy(triggerId: string | undefined): boolean {
		return triggerId !== undefined && this.#props().open && this.id === triggerId;
	}

	/** Whether the popup is mounted and owned by the trigger with `triggerId`. */
	isMountedBy(triggerId: string | undefined): boolean {
		return triggerId !== undefined && this.id === triggerId && this.#props().mounted;
	}

	/**
	 * The trigger a close that names none reports: the element registered under the active id now,
	 * or none once it unregistered. Without an id, the unregistered element the popup is open from.
	 */
	closeTrigger(): T["element"] | undefined {
		const id = this.id;
		return id == null ? (this.element ?? undefined) : this.#triggers.getById(id);
	}

	/** The id a registered trigger element has, or `null` for any other element. */
	idOf(element: T["element"] | undefined): string | null {
		if (!element) {
			return null;
		}
		for (const [id, registered] of this.#triggers.entries()) {
			if (registered === element) {
				return id;
			}
		}
		return null;
	}

	// 4. Intents
	/** Writes the trigger the popup belongs to. */
	set = (id: string | null, element: T["element"] | null): void => {
		this.#id = id;
		this.#element = element;
	};

	/**
	 * Registers a trigger element under `id`: refreshes the active trigger's element, or claims an
	 * open popup that has no active trigger; then `takeData` applies the trigger's data. Returns
	 * the unregistration, which leaves a replacement registered under the same id alone.
	 */
	register = (id: string, element: T["element"], takeData: () => void): (() => void) => {
		this.#triggers.add(id, element);
		const activeId = this.id;
		if (activeId === id) {
			this.#element = element;
			if (this.#props().open) {
				takeData();
			}
		} else if (activeId == null && this.#props().open && !this.#openedWithoutTrigger) {
			this.set(id, element);
			takeData();
		}
		return () => {
			if (this.#triggers.getById(id) === element) {
				this.#triggers.delete(id);
			}
		};
	};

	/** While the trigger `id` owns the mounted popup, its element is the popup's (and its data). */
	forward = (id: string, element: T["element"] | null, takeData: () => void): void => {
		if (this.isMountedBy(id)) {
			this.#element = element;
			takeData();
		}
	};

	/**
	 * Commits an open change's trigger (part of the open change's commit). A trigger still
	 * registered with another store (a handle moving between roots) comes with its id.
	 */
	commit = (
		open: boolean,
		trigger: T["element"] | undefined,
		knownTriggerId: string | undefined,
	): void => {
		const triggerId = this.idOf(trigger) ?? (trigger ? (knownTriggerId ?? null) : null);
		// A closing popup keeps its trigger, so exit animations and focus return still find it.
		if (triggerId || open) {
			this.set(triggerId, trigger ?? null);
		}
		// An open request without a trigger stays unassociated; a close keeps the flag until the
		// popup is effectively closed (a controlled root may decline the close).
		if (open) {
			this.#openedWithoutTrigger = trigger == null;
		}
	};

	/**
	 * The open popup moved to another trigger: its transitions run once more (it repositions), so
	 * the popup skips none until {@link finishTriggerChange}.
	 */
	beginTriggerChange = (): void => {
		this.#reportTriggerChange("began");
		this.#triggerChanging = true;
	};

	/**
	 * The move's transitions finished: while the popup stays with that trigger, it skips its
	 * transitions (`trigger-change`). Ignored once the move is over or the popup closed.
	 */
	finishTriggerChange = (): void => {
		if (!this.#triggerChanging) {
			return;
		}
		this.#triggerChanging = false;
		if (this.#props().open) {
			this.#reportTriggerChange("finished");
		}
	};

	/** The move is over before it finished: another move superseded it, or its follower left. */
	cancelTriggerChange = (): void => {
		this.#triggerChanging = false;
	};

	/** The popup closed: a pending move is over, and an applied `trigger-change` is dropped. */
	closeTriggerChange = (): void => {
		this.#triggerChanging = false;
		this.#reportTriggerChange("closed");
	};

	/** Forgets the last trigger element (a kept-mounted popup that closed). */
	forgetLastTrigger = (): void => {
		this.#lastAnchor.commit(null);
	};

	// Waits for the current work, so a replacement trigger with the same id can register first. A
	// canceled close keeps the trigger: the open popup isn't claimed by another one.
	#closeLost(id: string, lost: LostTriggerClose): void {
		lost.scheduler.microtask(() => {
			if (this.#props().open && this.id === id && !this.#triggers.getById(id) && lost.close()) {
				this.set(null, null);
			}
		});
	}

	// 5. Lifetime
	/**
	 * Lifetime work: the commit of the last trigger element, and the reconciliation of the active
	 * trigger with the registered ones, in an effect because registrations happen in attachments and
	 * the open state and `triggerId` may be controlled. With `lost` in the deps, an active trigger
	 * that was registered and went away while open closes the popup.
	 */
	connect(): void {
		const lost = this.#lost;
		// The last trigger element seen while mounted: the anchor, which reads the element first, so
		// when this commit runs doesn't change the answer.
		this.#lastAnchor.follow(() => this.#anchor);
		// The active id once its trigger was seen registered: a later miss is an unmount, not a
		// trigger that hasn't registered yet.
		let resolvedId: string | null = null;
		// Keeps the active trigger in step with the registered ones while the popup is open.
		$effect(() => {
			const open = this.#props().open;
			const activeId = this.id;
			const activeElement = this.#element;
			const triggerCount = this.#triggers.size;
			untrack(() => {
				if (!open) {
					resolvedId = null;
					this.#openedWithoutTrigger = false;
					return;
				}
				if (activeId) {
					const registered = this.#triggers.getById(activeId);
					if (registered) {
						resolvedId = activeId;
						if (registered !== activeElement) {
							this.#element = registered;
						}
						return;
					}
					// The active element may be registered under another id (its own element id).
					const id = this.idOf(activeElement ?? undefined);
					if (id) {
						resolvedId = id;
						this.#id = id;
					} else if (resolvedId === activeId) {
						if (lost) {
							this.#closeLost(activeId, lost);
						}
					} else {
						resolvedId = null;
					}
					return;
				}
				resolvedId = null;
				if (!this.#openedWithoutTrigger && triggerCount === 1) {
					const first = this.#triggers.entries().next();
					if (!first.done) {
						resolvedId = first.value[0];
						this.set(...first.value);
					}
				}
			});
		});
	}
}
