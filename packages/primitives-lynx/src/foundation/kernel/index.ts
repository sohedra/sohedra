// Kernel: what every Lynx part uses: the Lynx platform and its focus record, the text direction,
// the layout Lynx reports, and one object per tap.
export { DirectionContext, DirectionSetting, useDirection } from "./kernel-direction.js";
export { useFocusRecord } from "./kernel-focus-record.js";
export {
	keepUntransformedLayout,
	keepLayout,
	keepPage,
	keepScroll,
	layout,
	page,
} from "./kernel-layout.svelte.js";
export { isPhone, lynxPlatform } from "./kernel-platform.js";
export { sameTap } from "./kernel-tap.js";
export type {
	DirectionValue,
	FocusRecordProps,
	LynxTypes,
	PageRect,
	SohedraComponentProps,
} from "./kernel-types.js";
