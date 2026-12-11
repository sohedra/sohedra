import { DEV } from "esm-env";

import {
	type PlatformEvent,
	type PlatformTypes,
	type REASONS,
	warn,
} from "../../foundation/kernel/index.js";
import { detachedPopupDeps, PopupHandle } from "../../foundation/popup/index.js";
import { DialogStore } from "./dialog-store.svelte.js";
import type { DialogStoreProps } from "./dialog-types.js";

/** The inert store a handle exposes while no Dialog.Root is attached: it never opens. */
function createDetachedDialogStore<Payload>(): DialogStore<Payload> {
	// The props of a store no Dialog.Root gave any.
	const props: DialogStoreProps<Payload, PlatformTypes> = {
		defaultOpen: false,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		modal: undefined,
		disablePointerDismissal: undefined,
	};
	return new DialogStore<Payload>(() => props, {
		...detachedPopupDeps(),
		nodeId: "",
		parentNodeId: null,
	});
}

/**
 * Controls a Dialog imperatively and associates detached `Dialog.Trigger` components with a
 * `Dialog.Root`: pass it to the `handle` prop of the root and of triggers rendered outside it.
 * The imperative methods take effect only while a root using this handle is mounted.
 */
export class DialogHandle<Payload = unknown> extends PopupHandle<DialogStore<Payload>> {
	constructor() {
		super({
			fallback: createDetachedDialogStore<Payload>(),
			name: "Dialog",
			throwOnMissingTrigger: false,
		});
	}

	/**
	 * Opens the dialog, associated with the trigger with the given id, or with none for `null`.
	 * Call it from an event handler or an effect.
	 */
	open(triggerId: string | null): void {
		this.openByTrigger(triggerId);
	}

	/**
	 * Opens the dialog with the given payload, without associating it with any trigger. The
	 * payload is exposed to the root's `children`. Call it from an event handler or an effect.
	 */
	openWithPayload(payload: Payload): void {
		const attached = this.attachedChange();
		if (attached === null) {
			if (DEV) {
				warn(
					"DialogHandle.openWithPayload() was called while no root using this handle is mounted.",
					"The call and its payload were ignored; mount a root with this handle before opening it imperatively.",
				);
			}
			return;
		}
		attached.store.openWithPayload(
			payload,
			attached.event as PlatformEvent<PlatformTypes, typeof REASONS.imperativeAction>,
		);
	}

	/** Closes the dialog. Call it from an event handler or an effect. */
	close(): void {
		this.closePopup();
	}

	/** Whether the dialog is currently open; `false` while no root is attached. */
	get isOpen(): boolean {
		return this.attachedStore?.popup.open ?? false;
	}
}

/** Creates a new handle to connect a Dialog.Root with detached Dialog.Trigger components. */
export function createDialogHandle<Payload = unknown>(): DialogHandle<Payload> {
	return new DialogHandle<Payload>();
}
