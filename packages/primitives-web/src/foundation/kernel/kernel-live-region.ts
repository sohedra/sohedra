// Marks a live region's first text, so screen readers announce a message the region mounts with.
import type { Attachment } from "svelte/attachments";

import { webScheduler } from "./kernel-platform.js";
import { userAgent } from "./kernel-user-agent.js";

// Word Joiner is invisible and zero-width, so it forces a text mutation without shifting layout.
const LIVE_REGION_MARKER = "⁠";
// Safari VoiceOver needed roughly 200ms to reliably notice the initial polite live-region change.
const RESET_DELAY = 200;

function findLastTextNode(root: HTMLElement): Text | null {
	const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	let last: Text | null = null;
	for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
		if (node instanceof Text && node.data !== "") {
			last = node;
		}
	}
	return last;
}

/**
 * Marks a live region's text when the region mounts, so screen readers announce its first message
 * (a region that mounts with its text in place isn't a change). The marker goes away shortly after.
 */
export const attachLiveRegionMarker: Attachment<HTMLElement> = (root) => {
	if (userAgent.os.ios) {
		return;
	}
	const textNode = findLastTextNode(root);
	if (textNode === null) {
		return;
	}
	const original = textNode.data;
	const marked = `${original}${LIVE_REGION_MARKER}`;
	textNode.data = marked;
	const restore = () => {
		if (textNode.data === marked) {
			textNode.data = original;
		}
	};
	const cancel = webScheduler.timeout(restore, RESET_DELAY);
	return () => {
		cancel();
		restore();
	};
};
