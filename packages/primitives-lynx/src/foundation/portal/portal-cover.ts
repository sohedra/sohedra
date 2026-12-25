import { systemInfo, type PlatformType } from "@sohedra/svelte-lynx";

// A phone's overlay handles a touch only inside its child's box, so the view fills the screen and
// lets a tap through; a desktop's passes presses on, and that view would take them all.
/** @workaround overlay-touch-area kind=lynx-limit delete-when="Lynx's overlay on Android and iOS passes a touch outside its child on, as on desktop" */
const PHONES: readonly PlatformType[] = ["Android", "iOS", "Harmony"];

/** Whether the page runs on a phone. */
export function isPhone(): boolean {
	return PHONES.includes(systemInfo.platform);
}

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
