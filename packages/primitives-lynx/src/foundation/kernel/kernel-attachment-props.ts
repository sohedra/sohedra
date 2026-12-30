import { createAttachmentKey } from "svelte/attachments";

import type { ElementAttachment } from "./kernel-types.js";

/**
 * Props that carry `attachments` under keys made here, once: a wiring makes them while it
 * initialises and spreads them into its props. A key made on each read would make Svelte detach
 * and attach again every time.
 */
export function attachmentProps(...attachments: readonly ElementAttachment[]): {
	readonly [key: symbol]: ElementAttachment;
} {
	const props: { [key: symbol]: ElementAttachment } = {};
	for (const attachment of attachments) {
		props[createAttachmentKey()] = attachment;
	}
	return props;
}
