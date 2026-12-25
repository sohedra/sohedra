import { inertPlatform, Timeout, watch } from "../../foundation/kernel/index.js";
import { groupCloseDelay, groupOpenDelay } from "./tooltip-rules.js";
import type {
	TooltipDelayGroupProps,
	TooltipDelayGroupDeps,
	TooltipDelayGroupMember,
	TooltipDelayGroupSession,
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
	// The tooltip keeping the group active, through the timeout after it closed too: bookkeeping
	// nothing renders.
	#session: TooltipDelayGroupSession | null = null;

	/** Pure: reads no context. `props` is called when a delay is asked for. */
	constructor(props: () => TooltipDelayGroupProps, deps: TooltipDelayGroupDeps) {
		this.#props = props;
		this.#timeout = new Timeout(deps.scheduler);
		this.hasProvider = deps.hasProvider ?? true;
	}

	// 3. State
	/** The id of the member keeping the group active, if any. */
	get activeId(): string | null {
		return this.#session?.id ?? null;
	}

	/**
	 * A trigger's hover open delay: none while the group is active, else the trigger's own, the
	 * Provider's, or `fallback`.
	 */
	openDelay(triggerDelay: number | undefined, fallback: number): number {
		return groupOpenDelay(
			this.hasProvider && this.#session !== null,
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
	// A member opened: it becomes the active one; a different previous one closes, and both skip
	// their transitions.
	#open(member: TooltipDelayGroupMember): TooltipDelayGroupSession {
		const previous = this.#session;
		const session = { id: member.id, popup: member.capture() };
		// During the timeout, the previous popup may have reopened in another group.
		const reopened = this.#timeout.isStarted() && previous !== null && previous.popup.open;
		this.#timeout.clear();
		this.#session = session;
		const instant = previous !== null && previous.id !== session.id;
		session.popup.setInstantPhase(instant);
		if (instant && !reopened) {
			previous.popup.setInstantPhase(true);
			previous.popup.closeForSibling();
		}
		return session;
	}

	// A member closed: the group stays active for `timeout`, unless another member took over or the
	// popup moved to another trigger, still open.
	#close(session: TooltipDelayGroupSession): void {
		if (this.#session !== session) {
			return;
		}
		if (session.popup.open) {
			this.#session = null;
			return;
		}
		session.popup.setInstantPhase(false);
		this.#startTimeout();
	}

	#startTimeout(): void {
		const { timeout } = this.#props();
		if (!timeout) {
			this.#timeout.clear();
			this.#session = null;
			return;
		}
		this.#timeout.start(timeout, () => {
			this.#session = null;
		});
	}

	// 5. Lifetime
	/** Starts the group's effects. Call once, while the Provider initialises. */
	connect(): void {
		// A `timeout` that changes after a close starts over with its new length.
		watch(
			() => this.#props().timeout,
			() => {
				if (this.#timeout.isStarted()) {
					this.#startTimeout();
				}
			},
		);
		// The pending timeout never outlives the Provider.
		$effect(() => this.#timeout.clear);
	}

	/**
	 * Takes part in the group until the returned release, which an unmounting member calls. Called
	 * once by a trigger's store, from its `connect()`.
	 */
	register(member: TooltipDelayGroupMember): () => void {
		// The member's session while it is open. The unmount teardown reads this, never
		// `member.open`: a teardown read of state derived from an unbound `$bindable` `open`, in the
		// flush that wrote it, leaves that state stale (sveltejs/svelte#19099).
		let session: TooltipDelayGroupSession | null = null;
		// The group follows the member's open state.
		watch(
			() => member.open,
			(open) => {
				if (open) {
					session = this.#open(member);
				} else if (session) {
					this.#close(session);
					session = null;
				}
			},
		);

		// A member that unmounts while open releases the group.
		return () => {
			if (session && this.#session === session) {
				this.#session = null;
			}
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
