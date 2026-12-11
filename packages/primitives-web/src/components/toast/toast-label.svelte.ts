import type { ToastRootStore } from "@sohedra/primitives-core/toast";

import { type Props, useClaimedId, type WebTypes } from "../../foundation/kernel/index.js";
import { useToastRenderedContent } from "./toast-rendered-content.svelte.js";
import type { ToastLabelOptions, ToastLabel } from "./toast-types.js";

/** Whether a toast's title or description has something to show. */
function isRenderable(value: unknown): boolean {
	return value != null && typeof value !== "boolean" && value !== "";
}

/**
 * Toast.Title's and Toast.Description's wiring: the part shows its children or the toast's own
 * title or description (or what its `render` snippet places), and names the toast
 * (`aria-labelledby`, `aria-describedby`) while it shows something.
 */
export function useToastLabel(
	root: ToastRootStore<WebTypes>,
	options: () => ToastLabelOptions,
	fixed: { readonly part: "title" | "description"; readonly defaultId: string },
): ToastLabel {
	const value = $derived(fixed.part === "title" ? root.toast.title : root.toast.description);
	const content = useToastRenderedContent(() => ({
		hasContent: options().hasChildren || isRenderable(value),
		render: options().render,
	}));
	const claimed = useClaimedId(
		fixed.part === "title" ? root.titleId : root.descriptionId,
		() => ({ id: options().id, claimed: content.visible }),
		{ defaultId: fixed.defaultId },
	);
	return {
		get value() {
			return value;
		},
		get shouldRender() {
			return content.shouldRender;
		},
		get props(): Props {
			return { ...content.props, ...claimed.props };
		},
	};
}
