// Kernel: what every Lynx part uses: the Lynx platform and its focus record, `Part` and the merge of
// its props, the text direction, the layout Lynx reports, one object per event, and the keys that a
// control has used.
export { attachmentProps } from "./kernel-attachment-props.js";
export { coverSize } from "./kernel-cover.js";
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
export { keyFactsOf } from "./kernel-key-facts.js";
export { setLocale } from "./kernel-locale.svelte.js";
export { mergePropsN } from "./kernel-merged-props.js";
export { default as Part } from "./kernel-part.svelte";
export { askFocus, focusMoveCount, isPhone, itemLaidOut, lynxPlatform } from "./kernel-platform.js";
export { MAIN_BUTTON, onMouseMove, RIGHT_BUTTON, TAP_WITHIN } from "./kernel-mouse.js";
export { isShown } from "./kernel-shown.js";
export { sameEvent } from "./kernel-same-event.js";
export { isKeyTaken, takeKey } from "./kernel-taken-key.js";
export type {
	DirectionValue,
	FocusRecordProps,
	LocaleSettings,
	LynxTypes,
	PageRect,
	PartUserProps,
	Props,
	PropsInput,
	RenderProps,
	RenderSnippetProps,
	SohedraComponentProps,
	StateAttributesMapping,
} from "./kernel-types.js";
