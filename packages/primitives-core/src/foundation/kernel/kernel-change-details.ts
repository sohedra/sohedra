import type { REASONS } from "./kernel-reasons.js";
import type {
	ChangeEventDetailsFields,
	ChangeEventDetails,
	EventService,
	GenericEventDetailsFields,
	GenericEventDetails,
	PlatformEvent,
	PlatformTypes,
} from "./kernel-types.js";

/** The platform's event for a change nothing native caused; `undefined` on a platform without one. */
export function noneEvent<T extends PlatformTypes>(platform: {
	readonly events?: EventService<T> | undefined;
}): PlatformEvent<T, typeof REASONS.none> {
	// Boundary: a platform without `events` (a handle's inert one) forwards no event.
	return platform.events?.none() as PlatformEvent<T, typeof REASONS.none>;
}

// Core never constructs or reads the event: the platform passes it in (an imperative change gets
// the platform's event for a change with no native one), and core only forwards it.

/**
 * Creates change details with the given reason and utilities for preventing Sohedra's internal
 * event handling. The event is required: core never constructs events, so the
 * platform passes its event for a change with no native one.
 */
export function createChangeEventDetails<
	Reason extends string,
	CustomProperties extends object,
	T extends PlatformTypes,
>(
	reason: Reason,
	event: PlatformEvent<T, Reason>,
	trigger?: T["element"],
	customProperties?: CustomProperties,
): ChangeEventDetails<Reason, CustomProperties, T> {
	let canceled = false;
	let allowPropagation = false;
	const details: ChangeEventDetailsFields<Reason, CustomProperties, T> = {
		reason,
		event,
		cancel() {
			canceled = true;
		},
		allowPropagation() {
			allowPropagation = true;
		},
		get isCanceled() {
			return canceled;
		},
		get isPropagationAllowed() {
			return allowPropagation;
		},
		trigger,
		...(customProperties as CustomProperties),
	};
	return details as ChangeEventDetails<Reason, CustomProperties, T>;
}

/** Creates generic event details: a reason and the event, nothing to cancel. */
export function createGenericEventDetails<
	Reason extends string,
	CustomProperties extends object,
	T extends PlatformTypes,
>(
	reason: Reason,
	event: PlatformEvent<T, Reason>,
	customProperties?: CustomProperties,
): GenericEventDetails<Reason, CustomProperties, T> {
	const details: GenericEventDetailsFields<Reason, CustomProperties, T> = {
		reason,
		event,
		...(customProperties as CustomProperties),
	};
	return details as GenericEventDetails<Reason, CustomProperties, T>;
}
