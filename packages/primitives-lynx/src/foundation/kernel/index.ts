// Kernel: what every Lynx part uses: the Lynx platform, the layout Lynx reports, and one object per tap.
export { keepLayout, keepPage, keepScroll, layout, page } from "./kernel-layout.svelte.js";
export { lynxPlatform } from "./kernel-platform.js";
export { sameTap } from "./kernel-tap.js";
export type { LynxTypes, PageRect } from "./kernel-types.js";
