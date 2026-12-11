import { closeOnEscape } from "./dismiss-escape.js";
import type { DismissTrigger, DismissTriggerOptions } from "./dismiss-types.js";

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
