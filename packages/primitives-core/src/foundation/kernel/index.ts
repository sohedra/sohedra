// Kernel: what every store uses: contexts, ids, logging, events, reactivity, timers, the held press key, the user's accepted changes and the Platform contract with the facts a platform passes in.
export { type Bound, bound } from "./kernel-bound.js";
export {
	type ChangeEventDetails,
	createChangeEventDetails,
	createGenericEventDetails,
	type GenericEventDetails,
	type InstantType,
	type OpenChangeDetails,
} from "./kernel-change-details.js";
export { CommittedValue } from "./kernel-committed-value.svelte.js";
export {
	type DefaultedContext,
	defineContext,
	type DefinedContext,
	type DefinedContextOptions,
	missingProviderMessage,
} from "./kernel-context.js";
export { Emitter } from "./kernel-emitter.js";
export { Controllable } from "./kernel-controllable.svelte.js";
export { HeldKey } from "./kernel-held-key.js";
export { partId, sohedraId } from "./kernel-id.js";
export { error, resetLogs, warn } from "./kernel-log.js";
export {
	type ClaimReservation,
	ClaimedValue,
	type ClaimedValueReserve,
	type ClaimSlot,
} from "./kernel-claimed-value.svelte.js";
export {
	type InteractionEventType,
	type InteractionType,
	isMouseLikePointerType,
	type KeyInput,
	type Point,
	type PointerType,
	type Rect,
} from "./kernel-platform-values.js";
export {
	type AnyPlatformEvent,
	type Collator,
	type CollatorOptions,
	type FocusOptions,
	type FocusService,
	type FormService,
	inertPlatform,
	type LocaleService,
	type NumberFormatOptions,
	type NumberFormatter,
	type OrderObserver,
	type OrderService,
	type TreeService,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	type Scheduler,
} from "./kernel-platform.js";
export { REASONS } from "./kernel-reasons.js";
export { RegisteredViews } from "./kernel-registered-views.svelte.js";
export { keepShallowEqual } from "./kernel-shallow-equal.js";
export { Timeout } from "./kernel-timeout.js";
export type { Orientation, SohedraEvent, TextDirection, WithSohedraEvent } from "./kernel-types.js";
export { callUser } from "./kernel-user-callback.js";
export { UserChanges, type UserChangesOptions } from "./kernel-user-changes.svelte.js";
export { watch, type WatchOptions } from "./kernel-watch.svelte.js";
