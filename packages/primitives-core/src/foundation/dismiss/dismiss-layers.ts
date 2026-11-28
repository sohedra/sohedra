import type { PageService } from "../kernel/index.js";

// The order open popups stack in, page-wide: each opening takes the next layer, above every popup
// opened before it, and an event belongs to the highest layer that claims it. Every copy of the
// library on a page shares it through the platform's page; nothing writes it on the server.

/** The shared state, plain data: copies with the same key read and write it alike. */
interface LayerOrder {
	last: number;
	/** By the platform's own event object, which every popup's listener receives. */
	readonly claims: WeakMap<object, number>;
}

const LAYER_ORDER_KEY = "sohedra.dismiss-layers.v1";

function createLayerOrder(): LayerOrder {
	return { last: 0, claims: new WeakMap() };
}

// The order of this copy alone, on a platform with no page to share one on.
const ownOrder = createLayerOrder();

function isEventObject(event: unknown): event is object {
	return typeof event === "object" && event !== null;
}

/**
 * The layers open popups stack in on the page of `platform`. It reads the shared order when a
 * popup first asks, so building it has no effect.
 */
export class DismissLayers {
	readonly #platform: { readonly page?: PageService | undefined };
	#order: LayerOrder | undefined;

	constructor(platform: { readonly page?: PageService | undefined }) {
		this.#platform = platform;
	}

	get #shared(): LayerOrder {
		this.#order ??= this.#platform.page?.shared(LAYER_ORDER_KEY, createLayerOrder) ?? ownOrder;
		return this.#order;
	}

	/** The layer of a popup that opens now: above every popup opened before it. */
	next(): number {
		const order = this.#shared;
		order.last += 1;
		return order.last;
	}

	/** `layer` claims `event`: the event belongs to the highest layer that claims it. */
	claim(event: unknown, layer: number): void {
		if (isEventObject(event)) {
			const { claims } = this.#shared;
			claims.set(event, Math.max(claims.get(event) ?? 0, layer));
		}
	}

	/** Whether a layer above `layer` claimed `event`: that layer answers it, so this one leaves it. */
	isClaimedAbove(event: unknown, layer: number): boolean {
		return isEventObject(event) && (this.#shared.claims.get(event) ?? 0) > layer;
	}
}
