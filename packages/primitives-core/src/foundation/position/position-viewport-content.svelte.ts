import { CommittedValue, type PlatformTypes } from "../kernel/index.js";
import type {
	AnchoredViewportState,
	ViewportContentDeps,
	ViewportTriggerChange,
	ContentKey,
	TriggerOffset,
} from "./position-types.js";
import { getActivationDirection, nextContentKey } from "./position-viewport-rules.js";

/**
 * Which content a popup Viewport shows, and the Viewport part's state: {@link contentKey} changes
 * on each new trigger and once more when its payload arrives; {@link triggerChange} holds until
 * the platform has shown the change and calls {@link settle}.
 */
export class ViewportContent<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #popup: ViewportContentDeps<T>["popup"];
	readonly #measureTriggerOffset: ViewportContentDeps<T>["measureTriggerOffset"];

	// 2. Owned objects
	// What the last update settled on; written only by the commit in `connect()`.
	readonly #committed: CommittedValue<ContentKey>;
	// The trigger whose content the open popup showed when the platform last settled.
	#shown: T["element"] | null = $state.raw(null);
	// The offset of the last trigger change whose previous content is shown, and whether it still
	// is (on its way out).
	#previousOffset: TriggerOffset | null = $state.raw(null);
	#previousShown = $state(false);

	// 3. State
	// Derived, so the key changes in the same update as the trigger or payload, before anything
	// renders with it. A re-run with older values (an effect teardown) changes nothing.
	// `$derived.by` because `#popup` is set in the constructor, after these initialisers.
	readonly #next: ContentKey = $derived.by(() =>
		nextContentKey(this.#committed.current, this.#popup.activeTriggerId, this.#popup.payload),
	);
	/** The key of the content shown: a new one means the content is created anew. */
	readonly contentKey: number = $derived(this.#next.key);

	/** The trigger change the platform has yet to show, from the shown content's trigger. */
	readonly triggerChange: ViewportTriggerChange<T> | null = $derived.by(() => {
		const from = this.#shown;
		const to = this.#popup.activeTriggerElement;
		if (!from || !to || from === to || !this.#popup.open || !this.#popup.mounted) {
			return null;
		}
		return { from, to };
	});

	/**
	 * Where the content moves from, during the update that changes the trigger. A layout read in a
	 * derived, on purpose: the new content renders with its starting style in that same update,
	 * before the platform first styles it; an effect would be an update late.
	 */
	readonly incomingOffset: TriggerOffset | null = $derived.by(() => {
		const change = this.triggerChange;
		return change ? this.#measureTriggerOffset(change.from, change.to) : null;
	});

	/** The Viewport part's state. */
	readonly state: AnchoredViewportState = $derived.by(() => ({
		activationDirection: getActivationDirection(this.incomingOffset ?? this.#previousOffset),
		transitioning: this.#previousShown || this.incomingOffset != null,
		instant: this.#popup.instantType,
	}));

	/** Pure: the popup is read inside the deriveds, so each value stays reactive. */
	constructor(deps: ViewportContentDeps<T>) {
		const popup = deps.popup;
		this.#popup = popup;
		this.#measureTriggerOffset = deps.measureTriggerOffset;
		this.#committed = new CommittedValue<ContentKey>({
			initial: {
				triggerId: popup.activeTriggerId,
				payload: popup.payload,
				pendingPayload: false,
				key: 0,
			},
		});
	}

	// 4. Intents
	/**
	 * The platform has shown the content for the current trigger (and the change to it, if any).
	 * A closed popup shows no trigger's content, so reopening is never a trigger change.
	 */
	settle = (): void => {
		this.#shown = this.#popup.open ? this.#popup.activeTriggerElement : null;
	};

	/** The platform shows the content shown before the trigger change moved by `offset`. */
	showPrevious = (offset: TriggerOffset): void => {
		this.#previousOffset = offset;
		this.#previousShown = true;
	};

	/** The previous content is gone. */
	clearPrevious = (): void => {
		this.#previousShown = false;
	};

	// 5. Lifetime
	/**
	 * Commits each update's content key, so the next one is counted from it. The key is derived
	 * from committed state plus the current trigger and payload, so when this runs doesn't change
	 * the answer. Call once during component init (it creates an effect).
	 */
	connect(): void {
		// Keeps the committed key in step with the derived one, before the platform renders. Also on
		// mount: `open` (or the trigger) may have moved since the constructor.
		this.#committed.follow(() => this.#next);
	}
}
