// Kernel: what every store uses: contexts, ids, logging, events, reactivity, timers, the held press key, the user's accepted changes and the Platform contract with the facts a platform passes in.
export { bound } from "./kernel-bound.js";
export { createChangeEventDetails, createGenericEventDetails } from "./kernel-change-details.js";
export { CommittedValue } from "./kernel-committed-value.svelte.js";
export { defineContext, missingProviderMessage } from "./kernel-context.js";
export { Emitter } from "./kernel-emitter.js";
export { FocusLeave } from "./kernel-focus-leave.svelte.js";
export { FocusMirror } from "./kernel-focus-mirror.svelte.js";
export { Controllable } from "./kernel-controllable.svelte.js";
export { partId, sohedraId } from "./kernel-id.js";
export { error, resetLogs, warn } from "./kernel-log.js";
export { cachedLocale } from "./kernel-cached-locale.js";
export { ClaimedValue } from "./kernel-claimed-value.svelte.js";
export {
	createPropsMerge,
	makeEventPreventable,
	mergeClasses,
	mergeStyles,
} from "./kernel-merged-props.js";
export { isMouseLikePointerType } from "./kernel-platform-values.js";
export { inertPlatform } from "./kernel-platform.js";
export { REASONS } from "./kernel-reasons.js";
export { RegisteredViews } from "./kernel-registered-views.svelte.js";
export { keepShallowEqual } from "./kernel-shallow-equal.js";
export { nextTabStop } from "./kernel-tab-rules.js";
export { Timeout } from "./kernel-timeout.js";
export type {
	Orientation,
	SohedraEvent,
	TextDirection,
	WithSohedraEvent,
	Bound,
	ChangeEventDetails,
	GenericEventDetails,
	InstantType,
	OpenChangeDetails,
	DefaultedContext,
	DefinedContext,
	DefinedContextOptions,
	ClaimReservation,
	ClaimedValueReserve,
	ClaimSlot,
	InteractionEventType,
	InteractionType,
	KeyFacts,
	MergedProps,
	Point,
	PropHandler,
	PropsMergeInput,
	PropsMergeOptions,
	PointerType,
	Rect,
	AnyPlatformEvent,
	Collator,
	CollatorOptions,
	FocusOptions,
	FocusFacts,
	FocusLeaveDeps,
	FocusMirrorDeps,
	FocusMoveFacts,
	FocusService,
	EventService,
	FormService,
	LocaleService,
	NumberFormatOptions,
	NumberFormatter,
	OrderObserver,
	OrderService,
	TreeService,
	Platform,
	PlatformEvent,
	PlatformTypes,
	Scheduler,
	UserChangesOptions,
	WatchOptions,
} from "./kernel-types.js";
export { callUser } from "./kernel-user-callback.js";
export { UserChanges } from "./kernel-user-changes.svelte.js";
export { watch } from "./kernel-watch.svelte.js";
