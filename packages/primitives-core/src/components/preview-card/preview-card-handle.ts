import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { detachedPopupDeps, PopupHandle } from "../../foundation/popup/index.js";
import { PreviewCardStore } from "./preview-card-store.svelte.js";
import type { PreviewCardStoreProps } from "./preview-card-types.js";

/** The inert store a handle exposes while no PreviewCard.Root is attached: it never opens. */
function createDetachedPreviewCardStore<Payload>(): PreviewCardStore<Payload> {
	// The props of a store no PreviewCard.Root gave any.
	const props: PreviewCardStoreProps<Payload, PlatformTypes> = {
		defaultOpen: false,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
	};
	return new PreviewCardStore<Payload>(() => props, {
		...detachedPopupDeps(),
		changeEvent: () => undefined,
	});
}

/**
 * Controls a PreviewCard imperatively and associates detached `PreviewCard.Trigger` components
 * with a `PreviewCard.Root`: pass it to the `handle` prop of the root and of triggers rendered
 * outside it. The imperative methods take effect only while a root using this handle is mounted.
 */
export class PreviewCardHandle<Payload = unknown> extends PopupHandle<PreviewCardStore<Payload>> {
	constructor() {
		super({ fallback: createDetachedPreviewCardStore<Payload>(), name: "PreviewCard" });
	}

	/**
	 * Opens the preview card and associates it with the trigger with the given id. Call it from an
	 * event handler or an effect.
	 */
	open(triggerId: string): void {
		this.openByTrigger(triggerId);
	}

	/** Closes the preview card. Call it from an event handler or an effect. */
	close(): void {
		this.closePopup();
	}

	/** Whether the preview card is currently open; `false` while no root is attached. */
	get isOpen(): boolean {
		return this.attachedStore?.popup.open ?? false;
	}
}

/** Creates a new handle to connect a PreviewCard.Root with detached PreviewCard.Trigger components. */
export function createPreviewCardHandle<Payload = unknown>(): PreviewCardHandle<Payload> {
	return new PreviewCardHandle<Payload>();
}
