import type { KeyEvent } from "@opentui/core";
import { getHoverTiming } from "@sohedra/primitives-core/foundation/hover";
import {
	keepShallowEqual,
	missingProviderMessage,
} from "@sohedra/primitives-core/foundation/kernel";
import {
	HANDLE_STORE,
	type PopupTriggerData,
	type PopupView,
	useTriggerRegistration,
} from "@sohedra/primitives-core/foundation/popup";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { untrack } from "svelte";

import type { PressEvent } from "../button/index.js";
import { useFocusOpen } from "../focus/index.js";
import { useHoverTrigger } from "../hover/index.js";
import { attachmentProps, mergePropsN, type OpenTUITypes } from "../kernel/index.js";
import { markPopupTrigger } from "../popup-base/index.js";
import { readPressKey } from "../press/index.js";
import type { PopupTrigger, PopupTriggerOptions } from "./popup-types.js";

/**
 * A popup trigger's work: finds its kind's store (its handle's while it has a handle, else `root`)
 * and that store's popup, registers its element and forwards its data while it owns the popup, and opens
 * it on hover or focus for a kind that does. `fixed.part` names the part in the error without either. The press stays in the part.
 */
export function usePopupTrigger<
	Store extends { readonly popup: PopupView<OpenTUITypes> },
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

	const popup = $derived(store.popup);
	// Read once: a popup kind's behavior never changes.
	const behavior = untrack(() => popup.behavior);

	let element: OpenTUIElement | null = $state.raw(null);

	// What the trigger forwards to the popup while it owns it: the same object while its fields are
	// equal, so the registration forwards again only when one changes.
	const data: Data = $derived.by(keepShallowEqual(() => options().data));
	useTriggerRegistration<OpenTUITypes, Data>(() => ({
		popup,
		id: options().id,
		element,
		data,
	}));

	const hoverRow = behavior.hover;
	const hover =
		hoverRow &&
		useHoverTrigger(() => {
			const { hover: own, disabled } = options();
			return {
				popup,
				triggerElement: element,
				enabled: popup.triggerHoverEnabled(own?.openOnHover ?? false, disabled),
				...getHoverTiming(hoverRow, own?.delay ?? 0, own?.closeDelay ?? 0),
				safePolygon: own?.safePolygon ?? true,
				shouldOpen: own?.shouldOpen,
				left: own?.left,
				popupIgnoresMouse: popup.positionerIgnoresPointer,
			};
		});
	const focus = behavior.trigger?.opensOnFocus
		? useFocusOpen(() => ({ popup, triggerElement: element, enabled: !options().disabled }))
		: undefined;
	const pressed = (event: PressEvent) => {
		if (options().dismissEnabled !== false) {
			popup.dismiss.triggerPress(event);
		}
	};
	// Enter and Space press a trigger too, whatever it is drawn as.
	const closing = {
		onMouseDown: pressed,
		onKeyDown(event: KeyEvent) {
			if (readPressKey(event)) {
				pressed(event);
			}
		},
	};

	const props = mergePropsN([
		hover?.props,
		focus?.props,
		behavior.trigger?.closesOnPress ? closing : undefined,
		attachmentProps((node) => {
			element = node;
			const unmark = markPopupTrigger(node, () => options().disabled);
			return () => {
				element = null;
				unmark();
			};
		}),
	]);

	return {
		get store() {
			return store;
		},
		get element() {
			return element;
		},
		press(event, open) {
			// Recorded before the open change: the popup's initial focus reads it.
			if (!popup.open) {
				popup.setOpenMethod("name" in event ? "keyboard" : "mouse");
			}
			// Boundary: a handler runs on the attached box.
			open(element!);
		},
		props,
	};
}
