// One hover-out's safe polygon at work: what each pointer move decides, and the close it makes.

import { type PlatformTypes, type Scheduler, Timeout } from "../kernel/index.js";
import { hasOpenChild } from "./hover-rules.js";
import type { SafePolygon } from "./hover-safe-polygon.js";
import type { HoverPopupView, SafePolygonMove, SafePolygonSessionDeps } from "./hover-types.js";

/**
 * One hover-out's safe polygon at work: each move closes, keeps open, or closes unless another
 * move comes within 40ms.
 */
export class SafePolygonSession<T extends PlatformTypes = PlatformTypes> {
	readonly #polygon: SafePolygon;
	readonly #popup: Pick<HoverPopupView<T>, "tree" | "nodeId">;
	readonly #onClose: () => void;
	readonly #scheduler: Scheduler;
	readonly #closeSoon: Timeout;

	constructor(deps: SafePolygonSessionDeps<T>) {
		this.#polygon = deps.polygon;
		this.#popup = deps.popup;
		this.#onClose = deps.close;
		this.#scheduler = deps.scheduler;
		this.#closeSoon = new Timeout(deps.scheduler);
	}

	/**
	 * A pointer move. `null` is one the platform couldn't measure (the trigger or popup is gone):
	 * it only drops a pending close-soon.
	 */
	move = (input: SafePolygonMove | null): void => {
		this.#closeSoon.clear();
		if (!input) {
			return;
		}
		const decision = this.#polygon.decide({
			...input,
			hasOpenChild: hasOpenChild(this.#popup),
			now: this.#scheduler.now(),
		});
		if (decision === "close") {
			this.#closeIfNoOpenChild();
		} else if (decision === "close-soon") {
			this.#closeSoon.start(40, () => this.#closeIfNoOpenChild());
		}
	};

	#closeIfNoOpenChild() {
		if (!hasOpenChild(this.#popup)) {
			this.#closeSoon.clear();
			this.#onClose();
		}
	}

	/** The tracker went away: drops a pending close-soon. */
	stop = (): void => {
		this.#closeSoon.clear();
	};
}
