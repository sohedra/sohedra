import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { detachedPopupDeps, PopupHandle } from "../../foundation/popup/index.js";
import { TooltipStore } from "./tooltip-store.svelte.js";
import type { TooltipStoreProps } from "./tooltip-types.js";

/** The inert store a handle exposes while no Tooltip.Root is attached: it never opens. */
function createDetachedTooltipStore<Payload>(): TooltipStore<Payload> {
	// The props of a store no Tooltip.Root gave any.
	const props: TooltipStoreProps<Payload, PlatformTypes> = {
		defaultOpen: false,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		disabled: undefined,
		disableHoverablePopup: undefined,
		trackCursorAxis: undefined,
	};
	return new TooltipStore<Payload>(() => props, {
		...detachedPopupDeps(),
		changeEvent: () => undefined,
	});
}

/**
 * Controls a Tooltip imperatively and associates detached `Tooltip.Trigger` components with a
 * `Tooltip.Root`: pass it to the `handle` prop of the root and of triggers rendered outside it.
 * The imperative methods take effect only while a root using this handle is mounted.
 */
export class TooltipHandle<Payload = unknown> extends PopupHandle<TooltipStore<Payload>> {
	constructor() {
		super({ fallback: createDetachedTooltipStore<Payload>(), name: "Tooltip" });
	}

	/**
	 * Opens the tooltip and associates it with the trigger with the given id. Call it from an event
	 * handler or an effect.
	 */
	open(triggerId: string): void {
		this.openByTrigger(triggerId);
	}

	/** Closes the tooltip. Call it from an event handler or an effect. */
	close(): void {
		this.closePopup();
	}

	/** Whether the tooltip is currently open; `false` while no root is attached. */
	get isOpen(): boolean {
		return this.attachedStore?.popup.open ?? false;
	}
}

/** Creates a new handle to connect a Tooltip.Root with detached Tooltip.Trigger components. */
export function createTooltipHandle<Payload = unknown>(): TooltipHandle<Payload> {
	return new TooltipHandle<Payload>();
}
