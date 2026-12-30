// Kernel: what every terminal part uses: the platform of the renderer it draws on, `Part`
// and the merge of its props, the text direction, and its types.
export { attachmentProps } from "./kernel-attachment-props.js";
export {
	DirectionContext,
	DirectionSetting,
	flexDirectionOf,
	useDirection,
} from "./kernel-direction.js";
export { keyFactsOf, modifiersOf, typedCharacter } from "./kernel-key-facts.js";
export { lastPress, notePress } from "./kernel-last-press.js";
export { onLayoutChange, scrollIntoView } from "./kernel-layout.js";
export { mergePropsN } from "./kernel-merged-props.js";
export {
	captureMouse,
	followPress,
	holdPress,
	isDragged,
	isMouseOver,
	isPressPrevented,
	isWithin,
	preventLabelPress,
	startPress,
} from "./kernel-mouse.js";
export { default as Part } from "./kernel-part.svelte";
export { terminalPlatform, usePlatform } from "./kernel-platform.js";
export { addPopupTab, skipInTabOrder, tabStops } from "./kernel-tabbable.js";
export { isTextField, noteTextBox } from "./kernel-text-field.js";
export type {
	DirectionValue,
	ElementAttachment,
	OpenTUITypes,
	PartUserProps,
	Props,
	PropsInput,
	RenderProps,
	RenderSnippetProps,
	SohedraComponentProps,
} from "./kernel-types.js";
