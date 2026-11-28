// The order open popups stack in, page-wide: each opening takes the next layer, above every popup
// opened before it, and an event belongs to the highest layer that claims it. Module-level: every
// popup on a page shares one order and sees the same event; nothing writes it on the server.

let lastLayer = 0;
// By the platform's own event object, which every popup's listener receives.
const claims = new WeakMap<object, number>();

function isEventObject(event: unknown): event is object {
	return typeof event === "object" && event !== null;
}

/** The layer of a popup that opens now: above every popup opened before it. */
export function nextLayer(): number {
	lastLayer += 1;
	return lastLayer;
}

/** `layer` claims `event`: the event belongs to the highest layer that claims it. */
export function claimLayer(event: unknown, layer: number): void {
	if (isEventObject(event)) {
		claims.set(event, Math.max(claims.get(event) ?? 0, layer));
	}
}

/** Whether a layer above `layer` claimed `event`: that layer answers it, so this one leaves it. */
export function isClaimedAbove(event: unknown, layer: number): boolean {
	return isEventObject(event) && (claims.get(event) ?? 0) > layer;
}
