import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";

import type { WebTypes } from "../kernel/index.js";
import { closeOnEscape } from "./dismiss-escape.js";
import type { DismissTrigger } from "./dismiss-types.js";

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

/**
 * A trigger's side of dismissal: Escape while the trigger has focus and, with `fixed.press`, a
 * press on it (a tooltip closes on one). `options` is asked on each event.
 */
export function useDismissTrigger(
	options: () => DismissTriggerOptions,
	fixed: { readonly press?: boolean | undefined } = {},
): DismissTrigger {
	const onkeydown = (event: KeyboardEvent) => {
		const { popup, enabled } = options();
		if (enabled !== false) {
			closeOnEscape(popup, event);
		}
	};
	if (!fixed.press) {
		return { props: { onkeydown } };
	}
	const onPress = (event: MouseEvent | PointerEvent) => {
		const { popup, enabled } = options();
		if (enabled !== false) {
			popup.dismiss.triggerPress(event);
		}
	};
	return { props: { onkeydown, onpointerdown: onPress, onclick: onPress } };
}
