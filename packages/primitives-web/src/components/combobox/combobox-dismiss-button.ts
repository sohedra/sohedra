// The hidden dismiss buttons of a combobox on the web: before the input and after the popup while
// a focus trap holds it, so a screen reader can close it. The focus manager counts them inside.
import type { ComboboxDismissPosition, ComboboxStore } from "@sohedra/primitives-core/combobox";
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { HTMLAttributes } from "svelte/elements";

import { useButton } from "../../foundation/button/index.js";
import {
	attachmentProps,
	attachRef,
	createChangeEventDetails,
	visuallyHiddenInput,
	type WebTypes,
} from "../../foundation/kernel/index.js";

/** What `useComboboxDismissButton` returns. */
export interface ComboboxDismissButton {
	/** Whether the button renders: while the popup is open. */
	readonly rendered: boolean;
	/** For the `<span>` the button is. It holds an attachment. */
	readonly props: HTMLAttributes<HTMLSpanElement>;
}

/** The hidden dismiss button at `position`. Call once while the part initialises. */
export function useComboboxDismissButton(
	combobox: ComboboxStore<WebTypes>,
	position: ComboboxDismissPosition,
): ComboboxDismissButton {
	const button = useButton(() => ({ disabled: false, native: false }));
	const own = {
		"aria-label": "Dismiss",
		style: visuallyHiddenInput,
		onclick(event: MouseEvent & { currentTarget: HTMLElement }) {
			combobox.steps.requestOpen(
				false,
				createChangeEventDetails(REASONS.closePress, event, event.currentTarget),
			);
		},
		...attachmentProps(
			attachRef<HTMLElement>((element) => combobox.elements.setDismissButton(position, element)),
		),
	};
	const props = button.after(own) as HTMLAttributes<HTMLSpanElement>;
	return {
		get rendered() {
			return combobox.popup.open;
		},
		props: { ...props, tabindex: undefined },
	};
}
