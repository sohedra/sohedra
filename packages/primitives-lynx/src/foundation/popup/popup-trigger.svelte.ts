import {
	type InteractionType,
	keepShallowEqual,
	missingProviderMessage,
} from "@sohedra/primitives-core/foundation/kernel";
import {
	HANDLE_STORE,
	type PopupTriggerData,
	type PopupView,
	useTriggerRegistration,
} from "@sohedra/primitives-core/foundation/popup";
import type { LynxElement } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../button/index.js";
import { attachmentProps, isPhone, keepLayout, type LynxTypes } from "../kernel/index.js";
import type { PopupTrigger, PopupTriggerOptions } from "./popup-types.js";

/** What a press on a trigger was made with. */
function inputOf(event: PressEvent): InteractionType {
	if (event.type === "keydown") return "keyboard";
	return isPhone() ? "touch" : "mouse";
}

/**
 * A popup trigger's work: finds its kind's store (its handle's while it has a handle, else `root`)
 * and that store's popup, registers its element and forwards its data while it owns the popup.
 * `fixed.part` names the part in the error without either. The press stays in the part.
 */
export function usePopupTrigger<
	Store extends { readonly popup: PopupView<LynxTypes> },
	Data extends PopupTriggerData<unknown>,
>(
	root: Store | null,
	options: () => PopupTriggerOptions<Data>,
	fixed: { readonly part: string },
): PopupTrigger<Store> {
	// The handle the part starts with: a trigger needs a Root or a handle.
	if (!root && !options().handle) {
		throw new Error(missingProviderMessage(fixed.part, "Root", "given a handle"));
	}
	// A handle is made at module scope, before any platform: its store is this platform's once a
	// Root attaches, else an inert one. The one cast of a handle's store is here.
	const store: Store = $derived.by(() => {
		const { handle } = options();
		return handle ? (handle[HANDLE_STORE] as Store) : (root as Store);
	});

	let element: LynxElement | null = $state.raw(null);

	// What the trigger forwards to the popup while it owns it: the same object while its fields are
	// equal, so the registration forwards again only when one changes.
	const data: Data = $derived.by(keepShallowEqual(() => options().data));
	useTriggerRegistration<LynxTypes, Data>(() => ({
		popup: store.popup,
		id: options().id,
		element,
		data,
	}));

	return {
		get store() {
			return store;
		},
		press(event, open) {
			const { popup } = store;
			// Recorded before the open change: the popup's initial focus reads it.
			if (!popup.open) {
				popup.setOpenMethod(inputOf(event));
			}
			// Boundary: a handler runs on the attached element.
			open(element!);
		},
		props: {
			onlayoutchange: keepLayout,
			...attachmentProps((node) => {
				element = node;
				return () => (element = null);
			}),
		},
	};
}
