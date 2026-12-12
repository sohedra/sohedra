// Press: which keys press a button and when, and a press held on a button that repeats its step until it is released.
export type {
	KeyPhase,
	PointerPress,
	PressAndHoldListeners,
	PressAndHoldDeps,
	PressKey,
	PressTarget,
} from "./press-types.js";
export { HeldKey } from "./press-held-key.js";
export { isScrollMove, isTouchLikePointerType, PressAndHold } from "./press-and-hold.js";
export { pressesOnKey } from "./press-rules.js";
