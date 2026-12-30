import { mount, unmount } from "@sohedra/svelte-lynx";
import { getAllContexts } from "svelte";

import { PopupLayerContext } from "../popup-base/index.js";
import PortalPopup from "./portal-popup.svelte";
import type { PortalLayer } from "./portal-types.js";

/**
 * Draws a Portal part's view in a layer of its own while `portal.mounted`, with the part's contexts.
 * Call it once, while the part starts.
 */
export function usePortalLayer<State extends object>(portal: PortalLayer<State>): void {
	const context = getAllContexts();
	const around = PopupLayerContext.getOr(null);
	/** Where a layer in the page goes: into the layer around it, else last in the page. */
	const target = $derived(portal.props.isInPage ? (around?.element ?? null) : null);
	// The layer is there while the portal is mounted.
	$effect(() => {
		if (!portal.mounted) return;
		const layer = mount(PortalPopup<State>, {
			context,
			props: portal.props,
			...(target ? { target } : {}),
		});
		return () => unmount(layer);
	});
}
