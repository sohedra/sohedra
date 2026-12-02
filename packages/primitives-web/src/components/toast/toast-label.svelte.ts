import type { ToastRootStore } from "@sohedra/primitives-core/toast";

import { type Props, useClaimedId, type WebTypes } from "../../foundation/kernel/index.js";
import { useToastRenderedContent } from "./toast-rendered-content.svelte.js";

/** What `useToastLabel` reads, from the part's options function. */
export interface ToastLabelOptions {
	/** The part's `id` prop; the generated one when not given. */
	readonly id: string | null | undefined;
	/** Whether the part was given children (they always count as content). */
	readonly hasChildren: boolean;
	/** The part's `render` snippet, if any: what it renders by itself may be the content. */
	readonly render: unknown;
}

/** What a toast's label part renders. */
export interface ToastLabel {
	/** The toast's own title or description, shown when the part has no children. */
	readonly value: unknown;
	/** Whether the part renders its element. */
	readonly shouldRender: boolean;
	/** For the part's element: its id with the claim, and the content check. */
	readonly props: Props;
}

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
