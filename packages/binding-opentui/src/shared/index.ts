// What the compile step and the renderer both know: the elements, and the messages they report.
// Nothing here imports OpenTUI, whose core is native code, or Svelte.

export { ELEMENTS, ROOT } from "./elements.ts";
export type { Content, ElementInfo } from "./elements.ts";
export { messageOf, sohedraError } from "./messages.ts";
export type { MessageCode, MessageDetails } from "./messages.ts";
