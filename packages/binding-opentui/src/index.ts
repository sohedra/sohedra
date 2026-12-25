export { elementOf, useRenderer } from "./app/context.ts";
export { mount, render, unmount } from "./app/render.ts";
export type { MountOptions, RenderedApp, RenderOptions } from "./app/render.ts";
export { extend } from "./elements/kinds.ts";
export type { CustomElement, RenderableClass } from "./elements/kinds.ts";
export { Portal } from "./surfaces/portal.ts";
export type { PortalProps } from "./surfaces/portal.ts";
export { writeToScrollback } from "./surfaces/scrollback.ts";
export type { ScrollbackOptions } from "./surfaces/scrollback.ts";
export { createSlot, createSvelteSlotRegistry, createTreeSlot } from "./surfaces/slots.ts";
export type {
	BoundSlotProps,
	SlotContent,
	SlotMap,
	SlotOptions,
	SveltePlugin,
	SvelteSlotRegistry,
	TreeSlotOptions,
	TreeSlotProps,
} from "./surfaces/slots.ts";
export { onKey, onPaste, onSelection } from "./terminal/events.ts";
export type { KeyOptions } from "./terminal/events.ts";
export { useTerminal } from "./terminal/terminal.ts";
export type { Terminal } from "./terminal/terminal.ts";
export { onAnimationTick, useTimeline } from "./terminal/time.ts";
