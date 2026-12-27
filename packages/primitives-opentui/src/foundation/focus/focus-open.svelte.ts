import { FocusOpening, type FocusPopupView } from "@sohedra/primitives-core/foundation/focus";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { type OpenTUITypes, type Props, usePlatform } from "../kernel/index.js";
import { isEnabledTrigger } from "../popup-base/index.js";
import type { FocusOpenOptions } from "./focus-types.js";

/**
 * Opens a popup while its trigger has focus that a key gave it: hands the trigger's focus and blur to
 * core's focus opening. `options` is read whenever needed; its `popup` is the one the trigger reads now.
 * Call it while the trigger starts.
 */
export function useFocusOpen(options: () => FocusOpenOptions): { readonly props: Props } {
	const platform = usePlatform();
	const renderer = useRenderer();
	const popup: FocusPopupView<OpenTUITypes> = $derived(options().popup);
	const enabled = $derived(options().enabled);
	const focus = new FocusOpening<OpenTUITypes>(() => ({ delay: options().delay }), {
		popup: () => popup,
		platform,
	});
	focus.connect();

	const isOwnTrigger = (element: OpenTUIElement) =>
		popup.triggers.hasElement(element) && isEnabledTrigger(element);
	/** Whether a press is on its way: the focus it gives the trigger opens nothing. */
	let isPress = false;
	/** What had focus before the trigger: OpenTUI's event doesn't say. */
	let before: OpenTUIElement | null = null;

	function onMouseDown() {
		isPress = true;
		platform.scheduler.microtask(() => (isPress = false));
	}
	function onFocus() {
		const trigger = options().triggerElement;
		if (!enabled || isPress || !trigger) return;
		const fromOtherTrigger = before !== null && isOwnTrigger(before);
		focus.focus(platform.events.none(), { trigger, fromOtherTrigger });
	}
	function onBlur() {
		if (enabled) focus.blur(platform.events.none(), isOwnTrigger);
	}

	// What has focus, until the trigger takes it.
	$effect(() => {
		const { element } = platform.focus.record;
		if (element !== options().triggerElement) before = element;
	});
	// The terminal losing focus, while focus can open the popup.
	$effect(() => {
		if (!enabled) return;
		renderer.on("blur", focus.windowBlurred);
		return () => void renderer.off("blur", focus.windowBlurred);
	});
	// The popup's open changes, which block reopening on focus after a press or Escape.
	$effect(() => {
		if (!enabled) return;
		return popup.events.on("openchange", focus.openChanged);
	});
	// A pending open or close never outlives the trigger.
	$effect(() => focus.stop);

	return { props: { onMouseDown, onFocus, onBlur, onMouseOut: focus.pointerLeft } };
}
