import { type ClaimSlot, partId } from "@sohedra/primitives-core/foundation/kernel";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

import { attachmentProps } from "./kernel-attachment-props.js";
import { ownerDocument } from "./kernel-dom.js";
import type { Props } from "./kernel-merged-props.js";

/**
 * Runs `connect` once `element` is in a document, now or when it's moved there, and its cleanup
 * on teardown. Content inside a `<svelte:boundary>` that shows its `pending` snippet is attached in
 * a detached fragment, and moved into the document when it resolves.
 */
function whenConnected(element: Element, connect: () => () => void): () => void {
	if (element.isConnected) {
		return connect();
	}
	let release: (() => void) | undefined;
	const observer = new MutationObserver(() => {
		if (element.isConnected) {
			observer.disconnect();
			release = connect();
		}
	});
	// Moving the element out of its detached root (a fragment) changes that root; inserting a
	// detached root changes the document.
	const options = { childList: true, subtree: true };
	observer.observe(element.getRootNode(), options);
	observer.observe(ownerDocument(element), options);
	return () => {
		observer.disconnect();
		release?.();
	};
}

/**
 * An attachment that holds `claim(token, value)` while its element is in the document, so an
 * `aria-*` attribute never names a missing element; a new `get` value claims again. Each has its
 * own token, so an element replacing another (a `render` swap) keeps its claim.
 */
export function attachClaim<T>(
	claim: (token: object, value: T) => () => void,
	get: () => T | undefined,
): Attachment {
	return (element) => {
		const value = get();
		if (value === undefined) {
			return;
		}
		const token = {};
		return untrack(() => whenConnected(element, () => claim(token, value)));
	};
}

/**
 * Calls `onId` with the id the element renders with, once it is in the document and again each
 * time it changes; `onId` returns the release of what it did with that id. A part whose id another
 * element names reads it here, since its `render` snippet may give the element its own id or none.
 */
export function attachRenderedId(onId: (id: string) => (() => void) | undefined): Attachment {
	return (element) =>
		untrack(() =>
			whenConnected(element, () => {
				let id = element.id;
				let release = onId(id);
				const observer = new MutationObserver(() => {
					if (element.id !== id) {
						release?.();
						id = element.id;
						release = onId(id);
					}
				});
				observer.observe(element, { attributes: true, attributeFilter: ["id"] });
				return () => {
					observer.disconnect();
					release?.();
				};
			}),
		);
}

/** What `useClaimedId` reads, from the part's options function. */
export interface ClaimedIdOptions {
	/** The `id` prop. */
	readonly id: string | null | undefined;
	/**
	 * Whether the id is claimed now: an error names its control only while it shows.
	 * @default true
	 */
	readonly claimed?: boolean | undefined;
}

/**
 * A part whose id another element names (a Title, a Description, a Label): `props` hold its `id`
 * (the prop, else the id the slot reserves for one part, else `fixed.defaultId`) and claim on
 * `slot` the id its element renders with, while in the document. Before the slot's first effects
 * run (on the server too), the owner names what the part assumes: its id while claimed. Spread
 * `props` once on the part's element.
 */
export function useClaimedId(
	slot: ClaimSlot<string>,
	options: () => ClaimedIdOptions,
	fixed: { readonly defaultId: string },
): { readonly props: Props } {
	const reservation = slot.reserve?.();
	const id = $derived(partId(options().id, reservation?.value ?? fixed.defaultId));
	const claimed = $derived(options().claimed ?? true);
	if (reservation) {
		const initial = options();
		const assumed = (initial.claimed ?? true) ? partId(initial.id, reservation.value) : undefined;
		reservation.assume(assumed);
		// The part is gone: the next one takes the reserved id.
		$effect(() => reservation.release);
	}
	const claim = reservation ?? slot;
	const claimRenderedId = attachRenderedId((renderedId) =>
		renderedId ? claim.claim({}, renderedId) : undefined,
	);
	return {
		props: {
			get id() {
				return id;
			},
			...attachmentProps((element) => (claimed ? claimRenderedId(element) : undefined)),
		},
	};
}
