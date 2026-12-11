import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";

import type { Props, WebTypes } from "../kernel/index.js";

export interface DismissPopup {
	/** Spread on the popup's element. It holds an attachment. */
	readonly props: Props;
}

export interface DismissTrigger {
	/** Spread on the trigger's element. */
	readonly props: Props;
}

/** What a popup Root's dismissal is given once. */
export interface DismissRootFixed {
	/**
	 * The kind's own test of an outside press that would dismiss: whether it does, by where and
	 * how it landed (a dialog's: the main button, on its own backdrop when it has one). Asked while
	 * the event is dispatched. Absent, every such press dismisses.
	 */
	readonly dismissible?: ((event: MouseEvent | PointerEvent | TouchEvent) => boolean) | undefined;
}

/** What a trigger's dismissal reads, from its options function. */
export interface DismissTriggerOptions {
	/** The popup the trigger reads now: a detached trigger's popup can change. */
	readonly popup: DismissPopupView<WebTypes>;
	/**
	 * Whether the Root's dismissal reaches the trigger now (a tooltip's, only while its trigger
	 * owns it and its interactions run).
	 * @default true
	 */
	readonly enabled?: boolean | undefined;
}
