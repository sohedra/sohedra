import { systemInfo } from "@sohedra/svelte-lynx";

import { isPhone } from "./kernel-platform.js";

/**
 * The size of what covers the screen in a popup's layer. `100vh` is the page's height, and the layer
 * starts at the screen's top: with a bar of the app's over the page, that ends above the screen's
 * end. A phone may turn, so both sides are its longer one.
 */
export function coverSize(): string {
	if (!isPhone()) return "width: 100vw; height: 100vh";
	const { pixelWidth, pixelHeight, pixelRatio } = systemInfo;
	const side = Math.ceil(Math.max(pixelWidth, pixelHeight) / pixelRatio);
	return `width: ${side}px; height: ${side}px`;
}
