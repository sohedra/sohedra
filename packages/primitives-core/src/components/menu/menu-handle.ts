import { inertPlatform, type PlatformTypes } from "../../foundation/kernel/index.js";
import { detachedPopupDeps, PopupHandle } from "../../foundation/popup/index.js";
import { MenuStore } from "./menu-store.svelte.js";
import type { MenuStoreProps } from "./menu-types.js";

/** The inert store a handle exposes while no Menu.Root is attached: it never opens. */
function createDetachedMenuStore<Payload>(): MenuStore<Payload> {
	// The props of a store no Menu.Root gave any.
	const props: MenuStoreProps<Payload, PlatformTypes> = {
		defaultOpen: false,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		disabled: undefined,
		modal: undefined,
		highlightItemOnHover: undefined,
		onItemHighlighted: undefined,
		orientation: undefined,
		loopFocus: undefined,
		closeParentOnEsc: undefined,
		rtl: false,
	};
	return new MenuStore<Payload>(() => props, {
		...detachedPopupDeps(),
		platform: inertPlatform,
		parent: { type: undefined },
		rootId: "",
		parentNodeId: null,
		filter: null,
		listFocus: { focusItem: () => () => {}, scrollItem: () => {} },
	});
}

/**
 * Controls a Menu imperatively and associates detached `Menu.Trigger` components with a
 * `Menu.Root`: pass it to the `handle` prop of the root and of triggers rendered outside it.
 * The imperative methods take effect only while a root using this handle is mounted.
 */
export class MenuHandle<Payload = unknown> extends PopupHandle<MenuStore<Payload>> {
	constructor() {
		super({ fallback: createDetachedMenuStore<Payload>(), name: "Menu" });
	}

	/**
	 * Opens the menu and associates it with the trigger with the given id. Call it from an event
	 * handler or an effect.
	 */
	open(triggerId: string): void {
		this.openByTrigger(triggerId);
	}

	/** Closes the menu. Call it from an event handler or an effect. */
	close(): void {
		this.closePopup();
	}

	/** Whether the menu is currently open; `false` while no root is attached. */
	get isOpen(): boolean {
		return this.attachedStore?.popup.open ?? false;
	}
}

/** Creates a new handle to connect a Menu.Root with detached Menu.Trigger components. */
export function createMenuHandle<Payload = unknown>(): MenuHandle<Payload> {
	return new MenuHandle<Payload>();
}
