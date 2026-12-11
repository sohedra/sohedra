import { inertPlatform, Timeout, watch } from "../../foundation/kernel/index.js";
import { groupCloseDelay, groupOpenDelay } from "./tooltip-rules.js";
import type {
	TooltipDelayGroupProps,
	TooltipDelayGroupDeps,
	TooltipDelayGroupMember,
	TooltipDelayGroupCurrent,
} from "./tooltip-types.js";

/**
 * A group of tooltips sharing their delays: once one is open, moving to another opens it at once
 * (the instant phase) and closes the first, until `timeout` after the last one closed. Tooltips
 * outside a Provider share one group with no timeout, so opening one still closes another.
 */
export class TooltipDelayGroup {
	// 1. Inputs
	readonly #props: () => TooltipDelayGroupProps;
	/** Whether the group comes from a Tooltip.Provider. */
	readonly hasProvider: boolean;

	// 2. Owned objects
	readonly #timeout: Timeout;
	// The open member and its id: bookkeeping nothing renders.
	#currentId: string | null = null;
	#current: TooltipDelayGroupCurrent | null = null;

	/** Pure: reads no context. `props` is called when a delay is asked for. */
	constructor(props: () => TooltipDelayGroupProps, deps: TooltipDelayGroupDeps) {
		this.#props = props;
		this.#timeout = new Timeout(deps.scheduler);
		this.hasProvider = deps.hasProvider ?? true;
	}

	// 3. State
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

	/**
	 * Takes part in the group until the returned release, which an unmounting member calls. Called
	 * once by a trigger's store, from its `connect()`.
	 */
	register(member: TooltipDelayGroupMember): () => void {
		// The member's open state as the watch last saw it. The unmount teardown reads this, never
		// `member.open`: a teardown read of state derived from an unbound `$bindable` `open`, in the
		// flush that wrote it, leaves that state stale (sveltejs/svelte#19099).
		let lastOpen = member.open;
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
		return () => {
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
		};
	}
}

// The props of the group no Provider gave any: its own delays only, and no instant phase.
const NO_PROVIDER: TooltipDelayGroupProps = {
	delay: undefined,
	closeDelay: undefined,
	timeout: 0,
};

/**
 * The group of tooltips outside any Provider. Module-level: every such tooltip on the page shares
 * it. It has no timeout, so its timer never runs.
 */
export const DEFAULT_DELAY_GROUP: TooltipDelayGroup = new TooltipDelayGroup(() => NO_PROVIDER, {
	scheduler: inertPlatform.scheduler,
	hasProvider: false,
});
