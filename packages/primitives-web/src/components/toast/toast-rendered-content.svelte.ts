import { createAttachmentKey } from "svelte/attachments";

import type { Props } from "../../foundation/kernel/index.js";

/** What `useToastRenderedContent` reads, from the part's options function. */
export interface ToastRenderedContentOptions {
	/** Whether the part has content of its own (children, or the toast's content). */
	readonly hasContent: boolean;
	/** The part's `render` snippet, if any. */
	readonly render: unknown;
}

/** Whether a toast part shows, and the props that keep its element hidden while it is empty. */
export interface ToastRenderedContent {
	/** Whether the part renders its element. */
	readonly shouldRender: boolean;
	/** Whether the element shows content. */
	readonly visible: boolean;
	/** For the part's element: `hidden` while empty, and the attachment that watches it. */
	readonly props: Props;
}

/** Whether an element shows anything: a child element, or text. */
function hasRenderedContent(node: Element): boolean {
	for (const child of node.childNodes) {
		if (child.nodeType === 1 || (child.nodeType === 3 && child.textContent !== "")) {
			return true;
		}
	}
	return false;
}

/**
 * Whether a toast part shows: with content of its own, or with what its `render` snippet places
 * itself. A snippet can't be inspected, so with a `render` snippet and no content of its own the
 * part keeps its element mounted, hidden while the element is empty, and watches it for content.
 */
export function useToastRenderedContent(
	options: () => ToastRenderedContentOptions,
): ToastRenderedContent {
	let rendered = $state(false);
	const watching = $derived(!options().hasContent && options().render !== undefined);
	const shouldRender = $derived(options().hasContent || watching);
	const visible = $derived(options().hasContent || (watching && rendered));

	const CHECK = createAttachmentKey();
	function attachContentCheck(node: Element) {
		if (!watching) {
			return;
		}
		rendered = hasRenderedContent(node);
		const observer = new MutationObserver(() => {
			rendered = hasRenderedContent(node);
		});
		observer.observe(node, { childList: true, characterData: true, subtree: true });
		return () => {
			observer.disconnect();
			rendered = false;
		};
	}

	return {
		get shouldRender() {
			return shouldRender;
		},
		get visible() {
			return visible;
		},
		get props(): Props {
			return { hidden: visible ? undefined : true, [CHECK]: attachContentCheck };
		},
	};
}
