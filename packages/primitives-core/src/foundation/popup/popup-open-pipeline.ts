import { untrack } from "svelte";

import { callUser, type Controllable, type PlatformTypes } from "../kernel/index.js";
import type { OpenChangeSource } from "../popup-base/index.js";
import type { PopupOpenRecord } from "./popup-open-record.svelte.js";
import { dropsClose } from "./popup-rules.js";
import type {
	PopupChangeEventDetails,
	PopupHooks,
	PopupRequest,
	PopupRequestDetails,
} from "./popup-types.js";

/** The Root props a popup's open pipeline reads. */
export interface PopupOpenPipelineProps<Details> {
	/** Called when the popup is about to open or close; it may cancel the change. */
	readonly onOpenChange: ((open: boolean, details: Details) => void) | undefined;
}

/** What a popup's open pipeline is given once: the popup's open value and record, and its steps. */
export interface PopupOpenPipelineDeps<
	Details,
	Source extends OpenChangeSource,
	T extends PlatformTypes,
> {
	/** The popup's open value, which an accepted change writes. */
	readonly open: Controllable<boolean>;
	/** What the popup knows about its opening, told each step. */
	readonly record: PopupOpenRecord<T>;
	/** What the popup's kind adds to the pipeline. */
	readonly hooks: PopupHooks<Details, Source>;
	/** A close requested while closed was dropped: what it would have stopped (a hover open) stops. */
	readonly dropped: () => void;
	/** The trigger a close that names none reports, if any. */
	readonly closeTrigger: () => PopupChangeEventDetails<T>["trigger"];
	/** Tells the popup's interactions of an accepted change, before its commit. */
	readonly announce: (
		open: boolean,
		details: PopupChangeEventDetails<T>,
		source: OpenChangeSource,
	) => void;
	/** Commits what an accepted change brings beside its open value: its trigger, instant type and payload. */
	readonly commit: (request: PopupRequest<Details, Source>) => void;
	/** Unmounts the popup, once a change that was running when it was asked for has ended. */
	readonly unmount: () => void;
}

/**
 * Runs a popup's open changes, each through the same steps: a close while closed is dropped, the
 * kind's hook, the trigger a close reports, `preventUnmountOnClose()`, `onOpenChange` (which may
 * cancel), the announcement to the interactions, then one commit and the kind's after-hook.
 * `PopupStore` owns one.
 */
export class PopupOpenPipeline<
	Details extends PopupChangeEventDetails<T>,
	Source extends OpenChangeSource,
	T extends PlatformTypes = PlatformTypes,
> {
	readonly #props: () => PopupOpenPipelineProps<Details>;
	readonly #deps: PopupOpenPipelineDeps<Details, Source, T>;

	// A change is running; an unmount asked for during it waits for its end.
	#changing = false;
	#pendingUnmount = false;

	constructor(
		props: () => PopupOpenPipelineProps<Details>,
		deps: PopupOpenPipelineDeps<Details, Source, T>,
	) {
		this.#props = props;
		this.#deps = deps;
	}

	/** Opens or closes the popup through every step. Returns whether the change went through. */
	setOpen = (
		next: boolean,
		eventDetails: PopupRequestDetails<Details, T>,
		source: Source,
	): boolean => {
		// A generic `Details` hides that the shared interactions' details are among the kind's.
		const details = eventDetails as Details;
		const { open, record, hooks } = this.#deps;
		let accepted = false;
		this.#run(() => {
			if (dropsClose(next, open.current, record.requested)) {
				this.#deps.dropped();
				return;
			}
			const request: PopupRequest<Details, Source> = { next, details, source };
			if ((next ? hooks.open : hooks.close)?.call(hooks, request) === false) {
				return;
			}
			if (!next && details.trigger == null) {
				details.trigger = this.#deps.closeTrigger();
			}
			accepted = this.#propose(request);
			if (accepted) {
				this.#deps.commit(request);
				(next ? hooks.opened : hooks.closed)?.call(hooks, request);
			}
		});
		return accepted;
	};

	/**
	 * The popup's `unmount()` was called: during a change that may close it, it waits for the
	 * change's end. Returns whether it waits.
	 */
	waitsToUnmount = (): boolean => {
		if (this.#changing) {
			this.#pendingUnmount = true;
		}
		return this.#changing;
	};

	/**
	 * Runs an open change untracked, since a handle's `open()` may be called in an effect. An
	 * unmount asked for during it (from `onOpenChange`, before the close is committed) runs once the
	 * outermost change has ended.
	 */
	#run(change: () => void): void {
		const outer = this.#changing;
		this.#changing = true;
		try {
			untrack(change);
		} finally {
			this.#changing = outer;
		}
		if (!outer && this.#pendingUnmount) {
			this.#pendingUnmount = false;
			// Unmounts only if the popup really closed; a call during a declined close is dropped.
			this.#deps.unmount();
		}
	}

	/** `preventUnmountOnClose()`, `onOpenChange`, the announcement, then the open value's commit. */
	#propose(request: PopupRequest<Details, Source>): boolean {
		const { next, details, source } = request;
		const { open, record } = this.#deps;
		let preventUnmount = false;
		// The open session the close committed in; unset for an opening and a canceled close.
		let closeSession: object | undefined;
		details.preventUnmountOnClose = () => {
			preventUnmount = true;
			if (closeSession !== undefined) {
				record.preventUnmountFrom(closeSession);
			}
		};
		let accepted = false;
		const notify = (value: boolean, eventDetails: Details) => {
			callUser(this.#props().onOpenChange, value, eventDetails);
			if (!eventDetails.isCanceled) {
				accepted = true;
				this.#deps.announce(value, eventDetails, source);
			}
		};
		open.set(next, details, notify);
		if (!accepted) {
			return false;
		}
		record.accept({ open: next, reason: details.reason, preventUnmount });
		record.hear(open.current);
		if (!next) {
			closeSession = record.session;
		}
		return true;
	}
}
