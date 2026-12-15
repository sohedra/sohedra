// Lynx's focus record: core's focus mirror, which the focus and blur of each focusable part's
// element push into. A blur doesn't bubble or say where focus went, so the record waits for the
// next focus to settle.
import { lynxFocusRecord } from "./kernel-platform.js";
import type { FocusRecordProps } from "./kernel-types.js";

/** Reports the focus moves of a focusable part's element to the Lynx platform's focus record. */
export function useFocusRecord(): { readonly props: FocusRecordProps } {
	return {
		props: {
			// A focus Lynx reports shows, however it moved: Lynx has no focus-visible heuristic.
			onfocus: (event) => lynxFocusRecord.moved({ element: event.currentTarget, visible: true }),
			onblur: () => lynxFocusRecord.left(),
		},
	};
}
