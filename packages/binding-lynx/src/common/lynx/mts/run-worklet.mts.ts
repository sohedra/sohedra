/**
 * The global the engine calls for a main-thread function bound to an event or a gesture, when it is
 * set (`core/renderer/events/touch_event_handler.cc`). `worklet` is the value bound with
 * `__AddEvent` or `__SetGestureDetector`.
 */
export type RunWorklet = (
	worklet: unknown,
	params: readonly [event: unknown, gestureManager?: unknown],
	options: { readonly source: RunWorkletSource },
) => WorkletResult | undefined;

/** 1: an event; 2: a gesture. */
export type RunWorkletSource = 1 | 2;

/** What the main-thread function returns to the event. */
export interface WorkletResult {
	/** Bit 1 stops propagation; bit 2 stops immediate propagation. */
	readonly eventReturnResult?: number;
}
