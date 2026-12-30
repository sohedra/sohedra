// The terminal's primitives, on OpenTUI: every component's exports, then the key map, a key press
// to the move core reads.
export * from "./components/accordion/index.js";
export * from "./components/avatar/index.js";
export * from "./components/button/index.js";
export * from "./components/collapsible/index.js";
export * from "./components/direction-provider/index.js";
export * from "./components/meter/index.js";
export * from "./components/popover/index.js";
export * from "./components/progress/index.js";
export * from "./components/scroll-area/index.js";
export * from "./components/separator/index.js";
export * from "./components/switch/index.js";
export * from "./components/tabs/index.js";
export * from "./components/toggle-group/index.js";
export * from "./components/toggle/index.js";
export * from "./components/toolbar/index.js";
export { readMove } from "./foundation/move/index.js";
export type { KeyPress } from "./foundation/move/index.js";
