// Kernel: what every web part uses: the web platform, `Part`, props merging, attachments, change details, event facts, pointer capture, DOM helpers, tabbability, the text direction, the Content Security Policy settings, the styles that hide a native scrollbar and a password input's own reveal button, and claimed ids.
export { attachmentProps } from "./kernel-attachment-props.js";
export {
	createChangeEventDetails,
	createGenericEventDetails,
	type SohedraChangeEventDetails,
	type SohedraGenericEventDetails,
} from "./kernel-change-details.js";
export { attachClaim, attachRenderedId, useClaimedId } from "./kernel-claim.svelte.js";
export { CSPContext, CSPSettings } from "./kernel-csp.js";
export {
	DirectionContext,
	DirectionSetting,
	type DirectionValue,
	useDirection,
} from "./kernel-direction.js";
export {
	getComputedStyle,
	getNodeName,
	getParentNode,
	isElement,
	isHTMLElement,
	isLastTraversableNode,
	isOverflowElement,
	isShadowRoot,
	ownerDocument,
	ownerWindow,
} from "./kernel-dom.js";
export {
	fallbackEvent,
	getInteractionEventType,
	getKeyInput,
	getPointerType,
	isMouseEvent,
	isPointerEvent,
	isVirtualClick,
	isVirtualPointerEvent,
	makeEventPreventable,
	stopEvent,
} from "./kernel-event.js";
export { enqueueFocus, focusRequestCount } from "./kernel-focus-queue.js";
export {
	mergeClasses,
	mergeProps,
	mergePropsN,
	mergeStyles,
	type Props,
	type PropsInput,
} from "./kernel-merged-props.js";
export { default as Part } from "./kernel-part.svelte";
export {
	pageShared,
	type WebEvents,
	webPlatform,
	webScheduler,
	type WebTypes,
} from "./kernel-platform.js";
export { changePointerCapture } from "./kernel-pointer-capture.js";
export { attachLiveRegionMarker } from "./kernel-live-region.js";
export { attachRef } from "./kernel-ref.js";
export {
	activeElement,
	closest,
	closestWithin,
	contains,
	elementOf,
	getElementByIdFrom,
	getTarget,
	getTargetElement,
	treeRoot,
} from "./kernel-shadow-dom.js";
export { HIDE_NATIVE_REVEAL_CLASS_NAME, HIDE_NATIVE_REVEAL_STYLE } from "./kernel-native-reveal.js";
export { attachPlacedStyle, type PlacedStyle } from "./kernel-placed-style.js";
export {
	attachDisableScrollbarStyle,
	DISABLE_SCROLLBAR_ATTRIBUTE,
	DISABLE_SCROLLBAR_CLASS_NAME,
	DISABLE_SCROLLBAR_STYLE,
} from "./kernel-scrollbar.js";
export { ssrSafeProps } from "./kernel-ssr-safe-props.js";
export { getStateAttributesProps, type StateAttributesMapping } from "./kernel-state-attributes.js";
export { attachStyle } from "./kernel-style.js";
export { dispatchSyntheticClick } from "./kernel-synthetic-click.js";
export {
	disableFocusInside,
	enableFocusInside,
	focusable,
	type FocusableElement,
	getNextTabbable,
	getPreviousTabbable,
	getTabbableNearElement,
	isElementVisible,
	isInteractiveElement,
	isOutsideEvent,
	isTabbable,
	isTypeableCombobox,
	isTypeableElement,
	tabbable,
	TYPEABLE_SELECTOR,
} from "./kernel-tabbable.js";
export type {
	ClassProp,
	ConstructorOptions,
	NativeButtonProps,
	NonNativeButtonProps,
	PartUserProps,
	RenderProps,
	RenderSnippetProps,
	SohedraComponentProps,
	StyleProp,
} from "./kernel-types.js";
export { userAgent } from "./kernel-user-agent.js";
export {
	visuallyHidden,
	visuallyHiddenInput,
	visuallyHiddenInputProps,
} from "./kernel-visually-hidden.js";
