export type { ElementAnimation } from "./elements/animation.ts";
export type { AnimationOptions, Keyframe } from "./elements/keyframes.ts";
export type { Host, HostListener } from "./events/host-events.bts.ts";
export type { KeyboardState } from "./events/keyboard.svelte.ts";
export { mainThreadRef, runOnBackground } from "./functions/functions.bts.ts";
export type { MainThreadElement, MainThreadRef } from "./functions/main-thread-function.ts";
export {
	DefaultScrollGesture,
	ExclusiveGesture,
	FlingGesture,
	LongPressGesture,
	NativeGesture,
	PanGesture,
	RaceGesture,
	SimultaneousGesture,
	TapGesture,
} from "./gestures/gestures.ts";
export type {
	GestureCallback,
	GestureEvent,
	GestureStateManager,
	ScrollDeltaParams,
	ScrollParams,
	TouchParams,
} from "./gestures/gestures.ts";
export { mountPage, systemInfo } from "./mount-page.bts.ts";
export type { PlatformType, SystemInfo } from "./common/lynx/system-info.ts";
export type { MountOptions } from "./page/page.bts.ts";
export type { GlobalProps, InitData, PageValue } from "./page/host-values.svelte.ts";
export {
	fontScale,
	globalProps,
	host,
	initData,
	innerHeight,
	innerWidth,
	keyboard,
	mount,
	runOnMainThread,
	unmount,
} from "./page/page.bts.ts";
