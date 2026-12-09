// A filterable popup's label on the web: whether the part's element carries an `aria-label` the
// part can't see, which its `render` snippet puts there.
import type { Attachment } from "svelte/attachments";

import { attachmentProps, type Props } from "../kernel/index.js";

/**
 * Whether the part's element carries an `aria-label`, its user's or one its `render` snippet puts
 * after the part's props (which the part can't see): a labelled element needs no `aria-labelledby`.
 */
export function useRenderedLabel(): { readonly labelled: boolean; readonly props: Props } {
	let labelled = $state(false);
	const attach: Attachment<HTMLElement> = (element) => {
		const read = () => {
			labelled = element.hasAttribute("aria-label");
		};
		read();
		const observer = new MutationObserver(read);
		observer.observe(element, { attributes: true, attributeFilter: ["aria-label"] });
		return () => observer.disconnect();
	};
	return {
		get labelled() {
			return labelled;
		},
		props: attachmentProps(attach),
	};
}
