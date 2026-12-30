import type { LynxElement } from "@sohedra/svelte-lynx";

/** The layer a part is in, where a popup that belongs in the page goes. */
export interface PopupLayerView {
	readonly element: LynxElement | null;
	/** Whether the layer is a view of the page: a place in it counts from where that is on the screen. */
	readonly isInPage: boolean;
}
