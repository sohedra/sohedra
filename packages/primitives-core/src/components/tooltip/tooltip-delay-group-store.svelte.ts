import { untrack } from "svelte";

import { inertPlatform, type Scheduler, Timeout, watch } from "../../foundation/kernel/index.js";
import { groupCloseDelay, groupOpenDelay } from "./tooltip-rules.js";

/** The Tooltip.Provider props the group reads. */
export interface TooltipDelayGroupStoreProps {
	/** The open delay of the group's tooltips. */
	readonly delay: number | undefined;
	/** The close delay of the group's tooltips. */
	readonly closeDelay: number | undefined;
	/** How long after a close the next tooltip still opens instantly. */
	readonly timeout: number;
}

/** What a delay group is given once. */
export interface TooltipDelayGroupStoreDeps {
	/** The platform's clock, which times the group's instant phase. */
	readonly scheduler: Scheduler;
	/**
	 * Whether the group comes from a Tooltip.Provider.
	 * @default true
	 */
	readonly hasProvider?: boolean | undefined;
}

/** A trigger taking part in the group, as getters. */
export interface TooltipDelayGroupMember {
	/** Its popup's id: every trigger of one popup is the same member of the group. */
	readonly id: string;
	/** Whether its popup is open and was opened by this trigger. */
	readonly open: boolean;
	/** Whether its popup is open, by any trigger. */
	readonly popupOpen: boolean;
	/** Whether its popup skips its transitions because the group is in its instant phase. */
	setInstantPhase(value: boolean): void;
	/**
	 * What the group keeps of it while it is the open one, bound to its popup now: a detached
	 * trigger's popup changes when its Root remounts, and a later sibling must not close the new one.
	 */
	capture(): TooltipDelayGroupCurrent;
}

/** The open member's popup, as the group keeps it. */
export interface TooltipDelayGroupCurrent {
	/** Whether the popup skips its transitions because the group is in its instant phase. */
	setInstantPhase(value: boolean): void;
	/** Closes the popup because another member opened (reason `none`). */
	closeForSibling(): void;
}

/**
 * A group of tooltips sharing their delays: once one is open, moving to another opens it at once
 * (the instant phase) and closes the first, until `timeout` after the last one closed. Tooltips
 * outside a Provider share one group with no timeout, so opening one still closes another.
 */
export class TooltipDelayGroupStore {
	// 1. Inputs
	readonly #props: () => TooltipDelayGroupStoreProps;
	/** Whether the group comes from a Tooltip.Provider. */
	readonly hasProvider: boolean;

	// 2. Owned objects
	readonly #timeout: Timeout;
	// The open member and its id: bookkeeping nothing renders.
	#currentId: string | null = null;
	#current: TooltipDelayGroupCurrent | null = null;

	/** Pure: reads no context. `props` is called when a delay is asked for. */
	constructor(props: () => TooltipDelayGroupStoreProps, deps: TooltipDelayGroupStoreDeps) {
		this.#props = props;
		this.#timeout = new Timeout(deps.scheduler);
		this.hasProvider = deps.hasProvider ?? true;
	}

	// 3. Public state
	/** The id of the member keeping the group active, if any. */
	get activeId(): string | null {
		return this.#currentId;
	}

	/**
	 * A trigger's hover open delay: none while the group is active, else the trigger's own, the
	 * Provider's, or `fallback`.
	 */
	openDelay(triggerDelay: number | undefined, fallback: number): number {
		return groupOpenDelay(
			this.hasProvider && this.#currentId != null,
			triggerDelay,
			this.#props().delay,
			fallback,
		);
	}

	/** A trigger's hover close delay: its own, else the Provider's. */
	closeDelay(triggerCloseDelay: number | undefined): number {
		return groupCloseDelay(
			triggerCloseDelay,
			this.hasProvider ? this.#props().closeDelay : undefined,
		);
	}

	// 4. Intents
	#unset(): void {
		this.#current?.setInstantPhase(false);
		this.#currentId = null;
		this.#current = null;
		this.#timeout.clear();
	}

	// A member closed: the group stays active for `timeout`, unless another member took over.
	// Returns what to do when the member's open state next changes (or it unmounts).
	#memberClosed(member: TooltipDelayGroupMember): ((open: boolean) => void) | undefined {
		if (!this.#currentId || this.#currentId !== member.id) {
			return undefined;
		}
		member.setInstantPhase(false);
		const timeoutMs = this.#props().timeout;
		if (!timeoutMs) {
			this.#unset();
			return undefined;
		}
		const closingId = member.id;
		this.#timeout.start(timeoutMs, () => {
			if (member.popupOpen || (this.#currentId && this.#currentId !== closingId)) {
				return;
			}
			this.#unset();
		});
		return (open) => {
			if (open || this.#currentId !== closingId) {
				this.#timeout.clear();
			}
		};
	}

	// A member opened: it becomes the group's current one; a different previous one closes, and
	// both skip their transitions.
	#memberOpened(member: TooltipDelayGroupMember): void {
		const previous = this.#current;
		const previousId = this.#currentId;
		this.#timeout.clear();
		this.#current = member.capture();
		this.#currentId = member.id;
		if (previousId !== null && previousId !== member.id) {
			member.setInstantPhase(true);
			previous?.setInstantPhase(true);
			previous?.closeForSibling();
		} else {
			member.setInstantPhase(false);
			previous?.setInstantPhase(false);
		}
	}

	// 5. Lifetime
	/** Takes part in the group while connected. Called once by the Trigger part. */
	connectMember(member: TooltipDelayGroupMember): void {
		// The member's open state as the watch last saw it. The unmount teardown reads this, never
		// `member.open`: a teardown read of state derived from an unbound `$bindable` `open`, in the
		// flush that wrote it, leaves that state stale (sveltejs/svelte#19099).
		let lastOpen = untrack(() => member.open);
		let afterClose: ((open: boolean) => void) | undefined;
		// The group follows the member's open state.
		watch(
			() => member.open,
			(open) => {
				lastOpen = open;
				afterClose?.(open);
				afterClose = undefined;
				if (open) {
					this.#memberOpened(member);
				} else {
					afterClose = this.#memberClosed(member);
				}
			},
		);

		// An unmounting member releases the group, and resets it if it was open.
		$effect(() => () => {
			afterClose?.(lastOpen);
			afterClose = undefined;
			if (this.#currentId !== member.id) {
				return;
			}
			this.#current = null;
			if (!lastOpen) {
				return;
			}
			this.#currentId = null;
			this.#timeout.clear();
		});
	}
}

// The props of the group no Provider gave any: its own delays only, and no instant phase.
const NO_PROVIDER: TooltipDelayGroupStoreProps = {
	delay: undefined,
	closeDelay: undefined,
	timeout: 0,
};

/**
 * The group of tooltips outside any Provider. Module-level: every such tooltip on the page shares
 * it. It has no timeout, so its timer never runs.
 */
export const DEFAULT_DELAY_GROUP: TooltipDelayGroupStore = new TooltipDelayGroupStore(
	() => NO_PROVIDER,
	{ scheduler: inertPlatform.scheduler, hasProvider: false },
);
