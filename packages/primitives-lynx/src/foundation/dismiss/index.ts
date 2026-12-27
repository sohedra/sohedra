// Dismiss (the Lynx side): what closes a popup from outside it: a tap elsewhere, and a close request, which Android's Back sends.
export { requestClose } from "./dismiss-close-request.js";
export { markAncestorsInside } from "./dismiss-inside-marker.js";
export { useDismissRoot } from "./dismiss-root.svelte.js";
export type { DismissRootFixed, NestedPopupView } from "./dismiss-types.js";
