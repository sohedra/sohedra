// Portal (web only: core has no portal code): moves a popup's subtree into another container, with focus managed across the move or without, as the shared Portal part.
export { PortalContext } from "./portal-context.js";
export type { PortalContainer } from "./portal-move.svelte.js";
export { ownerVisuallyHidden } from "./portal-focus.svelte.js";
export { default as PopupPortal } from "./portal-popup.svelte";
export { PortalStore } from "./portal-store.svelte.js";
